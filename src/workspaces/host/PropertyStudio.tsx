import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteListingPhoto, uploadListingPhoto } from "@/lib/storage";
import {
  AMENITY_LABELS,
  CANCELLATION,
  CATEGORIES,
  CATEGORY_MAP,
  DIRECT_PAYMENT_METHOD_LABELS,
  DIRECT_PAYMENT_METHODS,
} from "@/modules/shared/catalog";
import { money } from "@/modules/shared/format";
import { validateForm } from "@/modules/shared/rules";
import {
  clearDraft,
  emptyForm,
  getCurrentHostAgreementVersion,
  saveDraft,
  saveDraftNow,
  submitDraft,
  useApp,
  useAuthSession,
} from "@/modules/shared/store";
import type {
  Cancellation,
  CategoryId,
  Currency,
  DirectPaymentMethod,
  Draft,
  ListingForm,
} from "@/modules/shared/types";
import { DateGrid } from "@/modules/shared/ui/date-grid";
import { SettlementPicker } from "@/modules/shared/ui/settlement-picker";
import {
  FieldRow,
  PageTitle,
  PhotoFrame,
  Surface,
  WorkspacePage,
  wsInput,
  wsSelect,
  wsTextarea,
} from "../core/ui";

const LocationMap = lazy(() => import("@/modules/travel/LocationMap"));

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

export function PropertyStudio() {
  const app = useApp();
  const session = useAuthSession();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const draft: Draft = app.draft ?? {
    listingId: "",
    step: 1,
    agreed: false,
    savedAt: "",
    form: emptyForm(),
  };

  const step = Math.min(Math.max(draft.step || 1, 1), WIZARD_STEPS.length);
  const form = draft.form;
  const issues = validateForm(form, app.settings);
  const enabledRegions = app.regions.filter((r) => r.enabled);
  const hostAgreementVersion = getCurrentHostAgreementVersion(app);

  const patchDraft = (patch: Partial<Draft>) => {
    saveDraft({ ...draft, ...patch });
  };

  const patchForm = (patch: Partial<ListingForm>) => {
    saveDraft({ ...draft, form: { ...form, ...patch } });
  };

  const handleSaveNow = async () => {
    setSaving(true);
    try {
      const res = await saveDraftNow(draft);
      toast.success(
        res.synced === "cloud" ? "Чернетку збережено у хмарі" : "Чернетку збережено локально",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося зберегти чернетку");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const nextPhotos = [...form.photos];
      for (const file of Array.from(files)) {
        if (nextPhotos.length >= app.settings.maxPhotos) {
          toast.info(`Досягнуто ліміт: максимум ${app.settings.maxPhotos} фото`);
          break;
        }
        const { url } = await uploadListingPhoto(file, session.uid ?? "host");
        nextPhotos.push(url);
      }
      patchForm({ photos: nextPhotos });
      toast.success("Фотографії успішно завантажено");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалося завантажити фото");
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async (index: number) => {
    const url = form.photos[index];
    const next = form.photos.filter((_, i) => i !== index);
    patchForm({ photos: next });
    if (url) {
      try {
        await deleteListingPhoto(url);
      } catch {
        // Ignore non-storage URLs
      }
    }
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    const next = [...form.photos];
    const [picked] = next.splice(index, 1);
    if (picked) {
      next.unshift(picked);
      patchForm({ photos: next });
      toast.success("Обкладинку об'єкта оновлено");
    }
  };

  const handlePublish = () => {
    const firstIssue = issues[0];
    if (firstIssue) {
      toast.error(firstIssue.text);
      patchDraft({ step: firstIssue.step });
      return;
    }
    if (!draft.agreed) {
      toast.error("Підтвердіть згоду з правилами розміщення ROVVELA");
      return;
    }
    try {
      submitDraft();
      toast.success(
        draft.listingId
          ? "Зміни в об'єкті збережено"
          : "Об'єкт успішно створено та відправлено на перевірку / публікацію",
      );
      void navigate({ to: "/host/listings" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Помилка публікації");
    }
  };

  const toggleAmenity = (key: string) => {
    const exists = form.amenities.includes(key);
    patchForm({
      amenities: exists ? form.amenities.filter((a) => a !== key) : [...form.amenities, key],
    });
  };

  const togglePaymentMethod = (method: DirectPaymentMethod) => {
    const current = form.acceptedPaymentMethods ?? ["cash", "card_to_owner"];
    const exists = current.includes(method);
    const next = exists ? current.filter((m) => m !== method) : [...current, method];
    patchForm({ acceptedPaymentMethods: next.length ? next : ["cash"] });
  };

  const addSeason = () => {
    const id = `s-${Date.now()}`;
    patchForm({
      seasonal: [
        ...form.seasonal,
        { id, from: "", to: "", price: Math.max(form.price || 1500, 100), label: "Сезонний тариф" },
      ],
    });
  };

  const isEditing = Boolean(draft.listingId);

  return (
    <WorkspacePage>
      <PageTitle
        title={isEditing ? "Редагування об'єкта" : "Нове оголошення"}
        subtitle={`Крок ${step} із ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step - 1]}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => void handleSaveNow()}
            >
              <Save className="size-4" /> {saving ? "Збереження…" : "Зберегти чернетку"}
            </Button>
            {isEditing && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearDraft();
                  void navigate({ to: "/host/listings" });
                }}
              >
                Скасувати
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Vertical Stepper Rail */}
        <nav
          aria-label="Кроки створення об'єкта"
          className="h-fit rounded-xl border border-slate-200/80 bg-white p-3"
        >
          <ol className="space-y-1">
            {WIZARD_STEPS.map((label, idx) => {
              const num = idx + 1;
              const active = num === step;
              const hasIssues = issues.some((i) => i.step === num);
              const done = num < 9 && !hasIssues && num < step;
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => patchDraft({ step: num })}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#0F4C45] text-white"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                    }`}
                  >
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded-md text-[11px] font-semibold tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : done
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {done ? <Check className="size-3" /> : num}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {hasIssues && !active && (
                      <span className="text-[10px] font-semibold text-amber-600">•</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Active Step Canvas */}
        <Surface title={`${step}. ${WIZARD_STEPS[step - 1]}`}>
          {step === 1 && (
            <div className="space-y-5">
              <FieldRow label="Категорія розміщення">
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {CATEGORIES.filter((c) => !app.disabledCategories.includes(c.id)).map((cat) => {
                    const selected = form.category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => patchForm({ category: cat.id as CategoryId })}
                        className={`rounded-lg border p-3 text-left transition-colors ${
                          selected
                            ? "border-[#0F4C45] bg-[#0F4C45]/[0.06] text-slate-950"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <p className="text-sm font-semibold">{cat.label}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{cat.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </FieldRow>

              <FieldRow
                label="Назва об'єкта"
                hint="Коротка і зрозуміла назва (мін. 5 символів, без телефонів і посилань)."
              >
                <input
                  value={form.title}
                  onChange={(e) => patchForm({ title: e.target.value })}
                  placeholder="Наприклад: Панорамний котедж біля лісу у Славському"
                  className={wsInput}
                />
              </FieldRow>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <FieldRow label="Макс. гостей">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.guests}
                    onChange={(e) => patchForm({ guests: Number(e.target.value) || 1 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Спальних місць">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.sleeps}
                    onChange={(e) => patchForm({ sleeps: Number(e.target.value) || 1 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Спалень">
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={form.bedrooms}
                    onChange={(e) => patchForm({ bedrooms: Number(e.target.value) || 0 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Ліжок">
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={form.beds}
                    onChange={(e) => patchForm({ beds: Number(e.target.value) || 1 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Ванних кімнат">
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={form.bathrooms}
                    onChange={(e) => patchForm({ bathrooms: Number(e.target.value) || 0 })}
                    className={wsInput}
                  />
                </FieldRow>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldRow label="Область">
                  <select
                    value={form.region}
                    onChange={(e) => patchForm({ region: e.target.value })}
                    className={wsSelect}
                  >
                    <option value="">Оберіть область…</option>
                    {enabledRegions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </FieldRow>
                <FieldRow label="Населений пункт (Україна)">
                  <SettlementPicker
                    value={form.city}
                    {...(form.region ? { regionId: form.region } : {})}
                    onChangeText={(text) => patchForm({ city: text })}
                    onSelect={(s) =>
                      patchForm({
                        city: s.name,
                        region: s.regionId || form.region,
                        lat: s.lat,
                        lng: s.lng,
                      })
                    }
                  />
                </FieldRow>
              </div>

              <FieldRow label="Вулиця, номер будинку або орієнтир">
                <input
                  value={form.address}
                  onChange={(e) => patchForm({ address: e.target.value })}
                  placeholder="вул. Карпатська, 12"
                  className={wsInput}
                />
              </FieldRow>

              <FieldRow
                label="Точка на карті"
                hint="Натисніть на карту або перетягніть маркер, щоб точно вказати розташування."
              >
                <div className="h-[320px] overflow-hidden rounded-lg border border-slate-200">
                  <Suspense
                    fallback={
                      <div className="grid h-full place-items-center text-sm text-slate-500">
                        Завантаження карти…
                      </div>
                    }
                  >
                    <LocationMap
                      lat={form.lat}
                      lng={form.lng}
                      onChange={(lat, lng) => patchForm({ lat, lng })}
                    />
                  </Suspense>
                </div>
                {form.lat !== 0 && form.lng !== 0 && (
                  <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                    Координати: {form.lat.toFixed(5)}, {form.lng.toFixed(5)}
                  </p>
                )}
              </FieldRow>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Завантажте фотографії об&apos;єкта ({form.photos.length} /{" "}
                    {app.settings.maxPhotos})
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Мінімум {app.settings.minPhotos} якісних фото (JPG, PNG, WEBP, HEIC). Перше фото
                    стає головною обкладинкою.
                  </p>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.heic,.heif"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  disabled={uploading}
                  className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="size-4" /> {uploading ? "Завантаження…" : "Обрати фото"}
                </Button>
              </div>

              {form.photos.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {form.photos.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                    >
                      <PhotoFrame
                        src={url}
                        alt={`Фото ${idx + 1}`}
                        className="aspect-[4/3] w-full"
                      />
                      <div className="flex items-center justify-between px-3 py-2 text-xs">
                        {idx === 0 ? (
                          <span className="font-semibold text-[#0F4C45]">Головна обкладинка</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMakeCover(idx)}
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950"
                          >
                            <Star className="size-3.5" /> Зробити обкладинкою
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Видалити фото"
                          onClick={() => void handleRemovePhoto(idx)}
                          className="text-rose-600 hover:text-rose-800"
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
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Позначте всі зручності, доступні гостям (обрано: {form.amenities.length}).
              </p>
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {Object.entries(AMENITY_LABELS).map(([key, label]) => {
                  const active = form.amenities.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAmenity(key)}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? "border-[#0F4C45] bg-[#0F4C45]/[0.07] font-medium text-slate-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <span>{label}</span>
                      {active && <Check className="size-4 text-[#0F4C45]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <FieldRow
                label="Детальний опис об'єкта"
                hint={`Мінімум ${app.settings.minDescription} символів (зараз: ${form.description.trim().length}). Не додавайте телефони, месенджери чи зовнішні посилання.`}
              >
                <textarea
                  rows={7}
                  value={form.description}
                  onChange={(e) => patchForm({ description: e.target.value })}
                  placeholder="Опишіть атмосферу, інтер'єр, краєвиди, відстань до інфраструктури та особливості відпочинку…"
                  className={wsTextarea}
                />
              </FieldRow>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <FieldRow label="Мінімум ночей">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={form.minNights}
                    onChange={(e) => patchForm({ minNights: Number(e.target.value) || 1 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Час заїзду (після)">
                  <input
                    type="time"
                    value={form.checkIn}
                    onChange={(e) => patchForm({ checkIn: e.target.value })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Час виїзду (до)">
                  <input
                    type="time"
                    value={form.checkOut}
                    onChange={(e) => patchForm({ checkOut: e.target.value })}
                    className={wsInput}
                  />
                </FieldRow>
              </div>

              <FieldRow label="Політика скасування">
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {(
                    Object.entries(CANCELLATION) as [
                      Cancellation,
                      { label: string; text: string },
                    ][]
                  ).map(([key, cfg]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => patchForm({ cancellation: key })}
                      className={`rounded-lg border p-3.5 text-left transition-colors ${
                        form.cancellation === key
                          ? "border-[#0F4C45] bg-[#0F4C45]/[0.06]"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-950">{cfg.label}</p>
                      <p className="mt-1 text-xs text-slate-500">{cfg.text}</p>
                    </button>
                  ))}
                </div>
              </FieldRow>

              <FieldRow label="Способи прямої оплати на місці">
                <div className="flex flex-wrap gap-2">
                  {DIRECT_PAYMENT_METHODS.map((m) => {
                    const active = (
                      form.acceptedPaymentMethods ?? ["cash", "card_to_owner"]
                    ).includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => togglePaymentMethod(m.id)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </FieldRow>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FieldRow label="Базова ціна за ніч">
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => patchForm({ price: Number(e.target.value) || 0 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Валюта">
                  <select
                    value={form.currency}
                    onChange={(e) => patchForm({ currency: e.target.value as Currency })}
                    className={wsSelect}
                  >
                    <option value="UAH">UAH (₴)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </FieldRow>
                <FieldRow label="Гостей у базовій ціні">
                  <input
                    type="number"
                    min={1}
                    max={form.guests}
                    value={form.includedGuests}
                    onChange={(e) => patchForm({ includedGuests: Number(e.target.value) || 1 })}
                    className={wsInput}
                  />
                </FieldRow>
                <FieldRow label="Доплата за доп. гостя / ніч">
                  <input
                    type="number"
                    min={0}
                    value={form.extraGuestFee}
                    onChange={(e) => patchForm({ extraGuestFee: Number(e.target.value) || 0 })}
                    className={wsInput}
                  />
                </FieldRow>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Сезонні ціни</p>
                    <p className="text-xs text-slate-500">
                      Необов&apos;язково: задайте підвищений або святковий тариф на конкретні дати.
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={addSeason}>
                    <Plus className="size-3.5" /> Додати сезон
                  </Button>
                </div>
                {form.seasonal.map((s, idx) => (
                  <div
                    key={s.id}
                    className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_130px_130px_110px_auto]"
                  >
                    <input
                      value={s.label ?? ""}
                      onChange={(e) => {
                        const next = [...form.seasonal];
                        next[idx] = { ...s, label: e.target.value };
                        patchForm({ seasonal: next });
                      }}
                      placeholder="Назва сезону"
                      className={wsInput}
                    />
                    <input
                      type="date"
                      value={s.from}
                      onChange={(e) => {
                        const next = [...form.seasonal];
                        next[idx] = { ...s, from: e.target.value };
                        patchForm({ seasonal: next });
                      }}
                      className={wsInput}
                    />
                    <input
                      type="date"
                      value={s.to}
                      onChange={(e) => {
                        const next = [...form.seasonal];
                        next[idx] = { ...s, to: e.target.value };
                        patchForm({ seasonal: next });
                      }}
                      className={wsInput}
                    />
                    <input
                      type="number"
                      min={1}
                      value={s.price}
                      onChange={(e) => {
                        const next = [...form.seasonal];
                        next[idx] = { ...s, price: Number(e.target.value) || 0 };
                        patchForm({ seasonal: next });
                      }}
                      className={wsInput}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        patchForm({ seasonal: form.seasonal.filter((x) => x.id !== s.id) })
                      }
                    >
                      <Trash2 className="size-4 text-rose-600" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Натискайте на дати, які вже зайняті або недоступні для бронювання. Пізніше ви завжди
                зможете оновити календар у розділі «Календар».
              </p>
              <DateGrid
                mode="owner"
                blocked={form.blockedDates}
                onSelectDay={(date) => {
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
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="size-4" /> Залишилося заповнити ({issues.length})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-amber-900">
                    {issues.map((i, idx) => (
                      <li
                        key={`${i.step}-${idx}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span>
                          Крок {i.step}: {i.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => patchDraft({ step: i.step })}
                          className="font-semibold underline"
                        >
                          Виправити
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="size-5 shrink-0 text-emerald-700" />
                  <span>
                    Усі обов&apos;язкові поля заповнено коректно. Об&apos;єкт готовий до публікації!
                  </span>
                </div>
              )}

              <div className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Назва та категорія</p>
                  <p className="mt-0.5 font-semibold text-slate-950">{form.title || "—"}</p>
                  <p className="text-xs text-slate-600">
                    {form.category ? CATEGORY_MAP[form.category]?.label : "Не обрано"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Розташування</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {form.city || "—"}, {form.address || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Тариф і місткість</p>
                  <p className="mt-0.5 font-semibold tabular-nums text-slate-950">
                    {money(form.price, form.currency)} / ніч · до {form.guests} гостей
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Медіа та зручності</p>
                  <p className="mt-0.5 text-slate-800 tabular-nums">
                    {form.photos.length} фото · {form.amenities.length} зручностей
                  </p>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-600">
                <input
                  type="checkbox"
                  checked={draft.agreed}
                  onChange={(e) => patchDraft({ agreed: e.target.checked })}
                  className="mt-0.5 size-4 rounded border-slate-300 accent-[#0F4C45]"
                />
                <span>
                  Підтверджую достовірність даних об&apos;єкта та погоджуюся з{" "}
                  <Link
                    to="/legal/$slug"
                    params={{ slug: "host-terms" }}
                    className="font-semibold text-slate-900 underline"
                  >
                    Умовами співпраці власника (v{hostAgreementVersion})
                  </Link>{" "}
                  і правилами розміщення ROVVELA.
                </span>
              </label>
            </div>
          )}

          {/* Footer Step Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={step <= 1}
              onClick={() => patchDraft({ step: step - 1 })}
            >
              <ArrowLeft className="size-4" /> Назад
            </Button>
            {step < WIZARD_STEPS.length ? (
              <Button
                type="button"
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={() => patchDraft({ step: step + 1 })}
              >
                Далі: {WIZARD_STEPS[step]} <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button
                type="button"
                className="bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
                onClick={handlePublish}
              >
                <CheckCircle2 className="size-4" />{" "}
                {isEditing ? "Зберегти зміни" : "Опублікувати об'єкт"}
              </Button>
            )}
          </div>
        </Surface>
      </div>
    </WorkspacePage>
  );
}
