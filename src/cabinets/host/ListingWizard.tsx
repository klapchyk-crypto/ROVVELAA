import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  CabinetHeader,
  Field,
  Panel,
  PhotoBox,
  fieldInputClass,
  fieldSelectClass,
  fieldTextareaClass,
} from "@/cabinets/shared/primitives";
import { Button } from "@/components/ui/button";
import { deleteListingPhoto, uploadListingPhoto } from "@/lib/storage";
import { cn } from "@/lib/utils";
import {
  AMENITY_LABELS,
  CANCELLATION,
  CATEGORIES,
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHODS,
} from "@/modules/shared/catalog";
import { addDays, money } from "@/modules/shared/format";
import { validateForm } from "@/modules/shared/rules";
import {
  clearDraft,
  emptyForm,
  normalizeListingForm,
  saveDraft,
  saveDraftNow,
  submitDraftAsync,
  useApp,
} from "@/modules/shared/store";
import type { Cancellation, CategoryId, Currency, DirectPaymentMethod, Draft, ListingForm } from "@/modules/shared/types";
import { DateGrid } from "@/modules/shared/ui/date-grid";
import { NumericInput } from "@/modules/shared/ui/numeric-input";
import { SettlementPicker } from "@/modules/shared/ui/settlement-picker";
import { LocationMap } from "@/modules/travel/maps";

export const WIZARD_STEPS = [
  "Основна інформація",
  "Місцезнаходження",
  "Фотографії",
  "Зручності",
  "Опис",
  "Правила проживання",
  "Ціна",
  "Календар доступності",
  "Перевірка та публікація",
] as const;

function makeInitialDraft(existing: Draft | null): Draft {
  if (existing && typeof existing === "object") {
    const rawStep = Number(existing.step);
    return {
      listingId: typeof existing.listingId === "string" ? existing.listingId : "",
      step: Number.isFinite(rawStep)
        ? Math.min(WIZARD_STEPS.length, Math.max(1, Math.round(rawStep)))
        : 1,
      agreed: Boolean(existing.agreed),
      savedAt: typeof existing.savedAt === "string" ? existing.savedAt : "",
      form: normalizeListingForm(existing.form),
    };
  }
  return {
    listingId: "",
    step: 1,
    agreed: false,
    savedAt: "",
    form: emptyForm(),
  };
}

export interface ListingWizardProps {
  expectedListingId?: string;
  adminMode?: boolean;
  returnTo?: string | null;
  onSaved?: () => void;
  onExit?: () => void;
}

export function ListingWizard({
  expectedListingId,
  adminMode = false,
  returnTo = "/host/listings",
  onSaved,
  onExit,
}: ListingWizardProps = {}) {
  const app = useApp();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(() => {
    const initial = makeInitialDraft(app.draft);
    return expectedListingId ? { ...initial, listingId: expectedListingId } : initial;
  });
  const draftRef = useRef<Draft>(draft);
  draftRef.current = draft;
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!app.draft) return;
    if (expectedListingId && app.draft.listingId !== expectedListingId) {
      return;
    }
    if (app.draft.listingId !== draftRef.current.listingId) {
      const next = makeInitialDraft(app.draft);
      const enforced = expectedListingId ? { ...next, listingId: expectedListingId } : next;
      draftRef.current = enforced;
      setDraft(enforced);
    }
  }, [app.draft, expectedListingId]);

  const step = Math.min(WIZARD_STEPS.length, Math.max(1, draft.step));
  const form = draft.form;
  const catDef = form.category ? CATEGORY_MAP[form.category] : null;
  const issues = useMemo(() => validateForm(form, app.settings), [form, app.settings]);
  const bookedDatesForListing = useMemo(() => {
    if (!draft.listingId) return [];
    const targetListing = app.listings.find((l) => l.id === draft.listingId);
    const activeStatuses = new Set(["confirmed", "checked_in", "awaiting_stay_confirmation"]);
    const dates = new Set<string>();
    for (const b of app.bookings) {
      if (b.listingId !== draft.listingId) continue;
      if (!targetListing?.isTest && b.isTest) continue;
      if (!activeStatuses.has(b.status)) continue;
      for (let i = 0; i < b.nights; i += 1) {
        dates.add(addDays(b.from, i));
      }
    }
    return Array.from(dates).sort();
  }, [draft.listingId, app.listings, app.bookings]);
  const issuesByStep = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const issue of issues) {
      const list = map.get(issue.step) ?? [];
      list.push(issue.text);
      map.set(issue.step, list);
    }
    return map;
  }, [issues]);

  const patchDraft = (updater: (prev: Draft) => Draft) => {
    const computed = updater(draftRef.current);
    const next = expectedListingId ? { ...computed, listingId: expectedListingId } : computed;
    draftRef.current = next;
    setDraft(next);
    saveDraft(next);
  };

  const patchForm = (patch: Partial<ListingForm>) => {
    patchDraft((prev) => ({
      ...prev,
      form: { ...prev.form, ...patch },
    }));
  };

  const setStep = (nextStep: number) => {
    const clamped = Math.min(WIZARD_STEPS.length, Math.max(1, nextStep));
    patchDraft((prev) => ({ ...prev, step: clamped }));
  };

  const handleSaveNow = async () => {
    setSaving(true);
    try {
      const currentDraft = expectedListingId
        ? { ...draftRef.current, listingId: expectedListingId }
        : draftRef.current;
      const res = await saveDraftNow(currentDraft);
      setDraft((prev) => {
        const next = {
          ...prev,
          ...(expectedListingId ? { listingId: expectedListingId } : {}),
          savedAt: res.savedAt,
        };
        draftRef.current = next;
        return next;
      });
      toast.success(res.synced === "cloud" ? "Чернетку збережено в хмарі" : "Чернетку збережено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти чернетку");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadListingPhoto(file, draftRef.current.listingId || "draft");
        uploadedUrls.push(res.url);
      }
      patchForm({
        photos: [...draftRef.current.form.photos, ...uploadedUrls].slice(0, app.settings.maxPhotos),
      });
      toast.success(`Завантажено фото: ${uploadedUrls.length}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося завантажити фото");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = (url: string) => {
    patchForm({ photos: draftRef.current.form.photos.filter((p) => p !== url) });
    void deleteListingPhoto(url);
  };

  const handlePublish = async () => {
    if (submitting) return;
    const currentDraft = expectedListingId
      ? { ...draftRef.current, listingId: expectedListingId }
      : draftRef.current;
    const activeIssues = validateForm(currentDraft.form, app.settings);
    const firstIssue = activeIssues[0];
    if (firstIssue) {
      setStep(firstIssue.step);
      toast.error(firstIssue.text);
      return;
    }
    if (!currentDraft.agreed) {
      toast.error("Підтвердьте актуальність даних та умови ROVVELA");
      return;
    }
    setSubmitting(true);
    try {
      saveDraft(currentDraft);
      await submitDraftAsync(currentDraft, {
        onBeforeClearDraft: () => {
          onSaved?.();
        },
      });
      toast.success(
        currentDraft.listingId ? "Зміни об'єкта збережено" : "Об'єкт успішно створено",
      );
      if (returnTo) {
        await navigate({ to: returnTo as "/host/listings" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти об'єкт");
    } finally {
      setSubmitting(false);
    }
  };

  const enabledRegions = app.regions.filter((r) => r.enabled);
  const availableAmenities = catDef ? catDef.amenities : Object.keys(AMENITY_LABELS).slice(0, 16);
  const paymentMethods: DirectPaymentMethod[] = form.acceptedPaymentMethods ?? ["cash", "card_to_owner"];

  return (
    <div className="space-y-6" data-testid={adminMode ? "admin-listing-wizard" : "host-listing-wizard"}>
      <CabinetHeader
        title={
          adminMode
            ? "Редагування об'єкта (Адміністратор)"
            : draft.listingId
              ? "Редагування об'єкта"
              : "Новий об'єкт розміщення"
        }
        subtitle={
          adminMode
            ? `Крок ${step} із ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step - 1]} · Власник об'єкта та всі бронювання зберігаються без змін`
            : `Крок ${step} із ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step - 1]}`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void handleSaveNow()} disabled={saving || submitting}>
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              Зберегти чернетку
            </Button>
            <Button
              variant="ghost"
              size="sm"
              data-testid="wizard-exit-btn"
              onClick={() => {
                onExit?.();
                clearDraft();
                if (returnTo) {
                  void navigate({ to: returnTo as "/host/listings" });
                }
              }}
            >
              {adminMode ? "До списку об'єктів" : "До об'єктів"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Stepper */}
        <aside className="lg:col-span-3">
          <Panel noPadding>
            <ol className="divide-y divide-neutral-100">
              {WIZARD_STEPS.map((label, idx) => {
                const n = idx + 1;
                const active = n === step;
                const hasIssue = (issuesByStep.get(n)?.length ?? 0) > 0;
                return (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => setStep(n)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-medium transition-colors",
                        active
                          ? "bg-[#0F4C45]/8 text-[#0F4C45]"
                          : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-full text-[11px] tabular-nums",
                            active
                              ? "bg-[#0F4C45] text-white"
                              : !hasIssue && n < 9
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-neutral-100 text-neutral-600",
                          )}
                        >
                          {!hasIssue && n < step ? <Check className="size-3" /> : n}
                        </span>
                        <span className="truncate">{label}</span>
                      </span>
                      {hasIssue && n !== 9 && (
                        <AlertCircle className="size-3.5 shrink-0 text-amber-600" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </aside>

        {/* Active step content */}
        <div className="space-y-5 lg:col-span-9">
          <Panel title={`${step}. ${WIZARD_STEPS[step - 1]}`}>
            {step === 1 && (
              <div className="space-y-5">
                <Field label="Категорія об'єкта">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {CATEGORIES.filter(
                      (c) => !app.disabledCategories.includes(c.id) || form.category === c.id,
                    ).map((c) => {
                      const selected = form.category === c.id;
                      const isDisabledCat = app.disabledCategories.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          data-testid={`wizard-cat-${c.id}`}
                          onClick={() => patchForm({ category: c.id as CategoryId })}
                          className={cn(
                            "rounded-lg border p-3.5 text-left transition-colors",
                            selected
                              ? "border-[#0F4C45] bg-[#0F4C45]/5"
                              : "border-neutral-200 hover:border-neutral-300",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-neutral-950">{c.label}</p>
                            {isDisabledCat && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                Приховано в каталозі
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-neutral-500">{c.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <Field label="Назва об'єкта" hint="Чітка та приваблива назва (від 6 символів)">
                  <input
                    value={form.title}
                    onChange={(e) => patchForm({ title: e.target.value })}
                    placeholder="Наприклад: Панорамний котедж у Верховині з терасою"
                    className={fieldInputClass}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-4">
                  <Field label="Макс. гостей">
                    <NumericInput
                      aria-label="Макс. гостей"
                      min={1}
                      max={200}
                      value={form.guests}
                      onChange={(guests) => patchForm({ guests })}
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label={catDef?.sleepsLabel ?? "Спальних місць"}>
                    <NumericInput
                      aria-label={catDef?.sleepsLabel ?? "Спальних місць"}
                      min={1}
                      max={200}
                      value={form.sleeps}
                      onChange={(sleeps) => patchForm({ sleeps, beds: Math.max(1, sleeps) })}
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label="Спалень">
                    <NumericInput
                      aria-label="Спалень"
                      min={0}
                      max={30}
                      value={form.bedrooms}
                      onChange={(bedrooms) => patchForm({ bedrooms })}
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label="Санвузлів">
                    <NumericInput
                      aria-label="Санвузлів"
                      min={0}
                      max={20}
                      value={form.bathrooms}
                      onChange={(bathrooms) => patchForm({ bathrooms })}
                      className={fieldInputClass}
                    />
                  </Field>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Область">
                    <select
                      value={form.region}
                      onChange={(e) => patchForm({ region: e.target.value })}
                      className={fieldSelectClass}
                    >
                      <option value="">Оберіть область</option>
                      {enabledRegions.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Населений пункт">
                    <SettlementPicker
                      value={form.city}
                      {...(form.region ? { regionId: form.region } : {})}
                      onChangeText={(city) => patchForm({ city })}
                      onSelect={(s) =>
                        patchForm({
                          city: s.name,
                          region: s.regionId,
                          lat: s.lat,
                          lng: s.lng,
                        })
                      }
                    />
                  </Field>
                </div>

                <Field label="Адреса або орієнтир">
                  <input
                    value={form.address}
                    onChange={(e) => patchForm({ address: e.target.value })}
                    placeholder="вул. Лісова, 12"
                    className={fieldInputClass}
                  />
                </Field>

                <div>
                  <p className="mb-2 text-xs font-medium text-neutral-700">
                    Точка на карті (клікніть або перетягніть маркер)
                  </p>
                  <div className="h-72 overflow-hidden rounded-xl border border-neutral-200">
                    <LocationMap
                      lat={form.lat}
                      lng={form.lng}
                      onChange={(lat, lng) => patchForm({ lat, lng })}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-5">
                  <div>
                    <p className="text-sm font-semibold text-neutral-950">
                      Завантажте фотографії ({form.photos.length} / {app.settings.maxPhotos})
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Мінімум {app.settings.minPhotos} якісних фото. Перше фото стане обкладинкою.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => void handlePhotoUpload(e.target.files)}
                    />
                    <Button
                      type="button"
                      className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {uploading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Upload className="size-4" />
                      )}
                      Обрати файли
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="Або додайте URL фотографії (https://…)"
                    className={cn(fieldInputClass, "min-w-0 flex-1")}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => {
                      const clean = photoUrlInput.trim();
                      if (!clean.startsWith("http")) {
                        toast.error("Вкажіть коректний URL (https://…)");
                        return;
                      }
                      patchForm({
                        photos: [...form.photos, clean].slice(0, app.settings.maxPhotos),
                      });
                      setPhotoUrlInput("");
                    }}
                  >
                    Додати URL
                  </Button>
                </div>

                {form.photos.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {form.photos.map((url, idx) => (
                      <div key={url + idx} className="group relative overflow-hidden rounded-lg border border-neutral-200">
                        <PhotoBox src={url} alt={`Фото ${idx + 1}`} className="h-36 w-full" />
                        <div className="flex items-center justify-between bg-white px-2.5 py-1.5 text-xs">
                          <span className="text-neutral-600">
                            {idx === 0 ? "Обкладинка" : `Фото #${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(url)}
                            className="text-red-700 hover:text-red-800"
                            aria-label="Видалити фото"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <p className="text-xs text-neutral-500">
                  Оберіть доступні зручності для гостей (мінімум 1).
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {availableAmenities.map((code) => {
                    const checked = form.amenities.includes(code);
                    return (
                      <label
                        key={code}
                        className={cn(
                          "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors",
                          checked
                            ? "border-[#0F4C45] bg-[#0F4C45]/5 text-neutral-950"
                            : "border-neutral-200 text-neutral-700 hover:bg-neutral-50",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            patchForm({
                              amenities: checked
                                ? form.amenities.filter((a) => a !== code)
                                : [...form.amenities, code],
                            })
                          }
                          className="size-4 accent-[#0F4C45]"
                        />
                        <span>{AMENITY_LABELS[code] ?? code}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <Field
                  label="Детальний опис об'єкта"
                  hint={`Мінімум ${app.settings.minDescription} символів (зараз: ${form.description.trim().length})`}
                >
                  <textarea
                    rows={7}
                    value={form.description}
                    onChange={(e) => patchForm({ description: e.target.value })}
                    placeholder="Опишіть простір, краєвид, особливості заїзду та що знаходиться поруч…"
                    className={fieldTextareaClass}
                  />
                </Field>
                {catDef && catDef.features.length > 0 && (
                  <Field label="Особливості локації">
                    <div className="flex flex-wrap gap-2">
                      {catDef.features.map((feat) => {
                        const active = form.features.includes(feat);
                        return (
                          <button
                            key={feat}
                            type="button"
                            onClick={() =>
                              patchForm({
                                features: active
                                  ? form.features.filter((f) => f !== feat)
                                  : [...form.features, feat],
                              })
                            }
                            className={cn(
                              "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                              active
                                ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                                : "border-neutral-200 text-neutral-700 hover:bg-neutral-50",
                            )}
                          >
                            {feat}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                )}
              </div>
            )}

            {step === 6 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Час заїзду">
                    <input
                      value={form.checkIn}
                      onChange={(e) => patchForm({ checkIn: e.target.value })}
                      placeholder="14:00"
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label="Час виїзду">
                    <input
                      value={form.checkOut}
                      onChange={(e) => patchForm({ checkOut: e.target.value })}
                      placeholder="11:00"
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label="Мін. кількість ночей">
                    <NumericInput
                      aria-label="Мін. кількість ночей"
                      min={1}
                      max={30}
                      value={form.minNights}
                      onChange={(minNights) => patchForm({ minNights })}
                      className={fieldInputClass}
                    />
                  </Field>
                </div>

                <Field label="Умови скасування">
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {(Object.keys(CANCELLATION) as Cancellation[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => patchForm({ cancellation: key })}
                        className={cn(
                          "rounded-lg border p-3.5 text-left transition-colors",
                          form.cancellation === key
                            ? "border-[#0F4C45] bg-[#0F4C45]/5"
                            : "border-neutral-200 hover:border-neutral-300",
                        )}
                      >
                        <p className="text-sm font-semibold text-neutral-950">
                          {CANCELLATION[key].label}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                          {CANCELLATION[key].text}
                        </p>
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Способи прямої оплати власнику">
                  <div className="space-y-2">
                    {DIRECT_PAYMENT_METHODS.map((m) => {
                      const active = paymentMethods.includes(m.id);
                      return (
                        <label
                          key={m.id}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-neutral-200 px-3.5 py-2.5 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => {
                              const next = active
                                ? paymentMethods.filter((x) => x !== m.id)
                                : [...paymentMethods, m.id];
                              patchForm({
                                acceptedPaymentMethods: next.length > 0 ? next : ["cash"],
                              });
                            }}
                            className="size-4 accent-[#0F4C45]"
                          />
                          <span>{m.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </Field>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Базова ціна за ніч">
                    <NumericInput
                      aria-label="Базова ціна за ніч"
                      min={0}
                      max={10_000_000}
                      emptyValue={0}
                      value={form.price}
                      onChange={(price) => patchForm({ price })}
                      placeholder="0"
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label="Валюта">
                    <select
                      value={form.currency}
                      onChange={(e) => patchForm({ currency: e.target.value as Currency })}
                      className={fieldSelectClass}
                    >
                      <option value="UAH">UAH (₴)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </Field>
                  <Field label="Застава (опційно)">
                    <NumericInput
                      aria-label="Застава (опційно)"
                      min={0}
                      max={10_000_000}
                      emptyValue={0}
                      value={form.deposit}
                      onChange={(deposit) => patchForm({ deposit })}
                      placeholder="0"
                      className={fieldInputClass}
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Включено гостей у базову ціну">
                    <NumericInput
                      aria-label="Включено гостей у базову ціну"
                      min={1}
                      max={50}
                      value={form.includedGuests}
                      onChange={(includedGuests) => patchForm({ includedGuests })}
                      className={fieldInputClass}
                    />
                  </Field>
                  <Field label="Доплата за додаткового гостя / ніч">
                    <NumericInput
                      aria-label="Доплата за додаткового гостя / ніч"
                      min={0}
                      max={1_000_000}
                      emptyValue={0}
                      value={form.extraGuestFee}
                      onChange={(extraGuestFee) => patchForm({ extraGuestFee })}
                      placeholder="0"
                      className={fieldInputClass}
                    />
                  </Field>
                </div>

                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600">
                  Гість сплачує повну вартість проживання напряму вам. Комісія ROVVELA{" "}
                  <strong className="text-neutral-950">{app.settings.commissionPct}%</strong>{" "}
                  нараховується лише після завершення періоду проживання та підтвердження вами
                  фактичного проживання.{" "}
                  <Link
                    to="/legal/$slug"
                    params={{ slug: "commission-rules" }}
                    className="font-semibold text-[#0F4C45] underline underline-offset-2"
                  >
                    Політика комісії та взаєморозрахунків
                  </Link>
                </div>
              </div>
            )}

            {step === 8 && (
              <div className="space-y-4">
                <p className="text-xs text-neutral-600">
                  Натисніть на дати, які ви хочете закрити для бронювання. Ви також зможете змінювати
                  їх будь-коли у розділі «Календар».
                </p>
                <DateGrid
                  mode="owner"
                  blocked={form.blockedDates}
                  occupied={bookedDatesForListing}
                  currency={form.currency}
                  onToggle={(date) => {
                    if (bookedDatesForListing.includes(date)) return;
                    const exists = form.blockedDates.includes(date);
                    patchForm({
                      blockedDates: exists
                        ? form.blockedDates.filter((d) => d !== date)
                        : [...form.blockedDates, date].sort(),
                    });
                  }}
                />
              </div>
            )}

            {step === 9 && (
              <div className="space-y-5">
                {issues.length > 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-900">
                      Перед публікацією заповніть обов'язкові поля:
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-amber-800">
                      {issues.map((issue, i) => (
                        <li key={i} className="flex items-center justify-between gap-2">
                          <span>• {issue.text}</span>
                          <button
                            type="button"
                            onClick={() => setStep(issue.step)}
                            className="shrink-0 font-semibold underline"
                          >
                            Крок {issue.step}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                    <CheckCircle2 className="size-4 shrink-0" />
                    <span>Усі обов'язкові дані заповнено — об'єкт готовий до публікації.</span>
                  </div>
                )}

                <div className="grid gap-4 rounded-xl border border-neutral-200 p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-neutral-500">Об'єкт</p>
                    <p className="mt-0.5 font-semibold text-neutral-950">
                      {form.title || "Без назви"}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-600">
                      {catDef?.label ?? "Категорія не обрана"} · {form.city || "Місто не вказано"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Умови та ціна</p>
                    <p className="mt-0.5 font-semibold text-neutral-950 tabular-nums">
                      {money(form.price, form.currency)} / ніч
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-600">
                      До {form.guests} гостей · мін. {form.minNights} ночей · фото:{" "}
                      {form.photos.length}
                    </p>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-700">
                  <input
                    type="checkbox"
                    checked={draft.agreed}
                    onChange={(e) => patchDraft((prev) => ({ ...prev, agreed: e.target.checked }))}
                    className="mt-0.5 size-4 shrink-0 accent-[#0F4C45]"
                  />
                  <span>
                    Підтверджую достовірність інформації, фотографій та цін, а також погоджуюсь із{" "}
                    <Link
                      to="/legal/$slug"
                      params={{ slug: "host-terms" }}
                      className="font-semibold text-[#0F4C45] underline underline-offset-2"
                    >
                      Умовами для власників житла
                    </Link>{" "}
                    та{" "}
                    <Link
                      to="/legal/$slug"
                      params={{ slug: "commission-rules" }}
                      className="font-semibold text-[#0F4C45] underline underline-offset-2"
                    >
                      Політикою комісії ({app.settings.commissionPct}% лише за фактично підтверджені
                      проживання)
                    </Link>
                    .{" "}
                    <Link
                      to="/host/documents"
                      className="font-medium text-neutral-900 underline underline-offset-2"
                    >
                      Відкрити всі документи власника
                    </Link>
                  </span>
                </label>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5">
              <Button
                type="button"
                variant="outline"
                disabled={step === 1 || submitting}
                onClick={() => setStep(step - 1)}
              >
                <ArrowLeft className="size-4" /> Назад
              </Button>
              {step < WIZARD_STEPS.length ? (
                <Button
                  type="button"
                  className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                  onClick={() => setStep(step + 1)}
                >
                  Далі <ArrowRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={submitting}
                  className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                  onClick={() => void handlePublish()}
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  {draft.listingId ? "Зберегти зміни" : "Опублікувати об'єкт"}
                </Button>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function HostAddListingPage() {
  const app = useApp();

  useEffect(() => {
    if (app.draft && app.draft.listingId) {
      clearDraft();
    }
  }, [app.draft]);

  if (app.draft?.listingId) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center p-6">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" />
      </div>
    );
  }

  return <ListingWizard key="new-listing" />;
}
