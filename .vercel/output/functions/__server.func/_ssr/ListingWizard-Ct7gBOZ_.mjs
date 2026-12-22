import { i as __toESM, n as __exportAll$1 } from "../_runtime.mjs";
import { X as money, a as CATEGORY_MAP, c as DIRECT_PAYMENT_METHODS, g as addDays, i as CATEGORIES, n as CANCELLATION, pt as validateForm, t as AMENITY_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Ft as saveDraft, H as getSupabaseBrowserClient, It as saveDraftNow, M as getAccessToken, O as emptyForm, P as getCurrentAuthUser, U as getSupabaseUrl, _ as cn, _n as useApp, et as isSupabaseConfigured, g as clearDraft, h as classifySupabaseError, lt as normalizeListingForm, t as Button, tn as submitDraftAsync, wt as recordSupabaseDiagnosticError } from "./store-Dq-N5U6i.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react2.mjs";
import { t as ArrowRight } from "../_libs/lucide-react3.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { n as Save, r as CircleAlert, t as Upload } from "../_libs/lucide-react22.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as LoaderCircle } from "../_libs/lucide-react45.mjs";
import { t as Trash2 } from "../_libs/lucide-react69.mjs";
import { l as Panel, o as Field, r as CabinetHeader, u as PhotoBox } from "./primitives-BSMzPKTD.mjs";
import { t as DateGrid } from "./date-grid-syIJ5xNm.mjs";
import { t as SettlementPicker } from "./settlement-picker-C6656kSl.mjs";
import { n as LocationMap } from "./maps-BSGZCe4D.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/ListingWizard-Ct7gBOZ_.js
var ListingWizard_Ct7gBOZ__exports = /* @__PURE__ */ __exportAll$1({
	n: () => ListingWizard_exports,
	t: () => ListingWizard
});
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var SUPABASE_BUCKETS = {
	listingPhotos: "listing-photos",
	userAvatars: "user-avatars",
	documents: "documents",
	supportAttachments: "support-attachments"
};
var MAX_IMAGE_EDGE = 1920;
var JPEG_QUALITY = .86;
var UPLOAD_TIMEOUT_MS = 28e3;
var PhotoUploadError = class extends Error {
	code;
	constructor(code, message) {
		super(message);
		this.name = "PhotoUploadError";
		this.code = code;
	}
};
function detectImageMagicMime(bytes) {
	if (bytes.length < 12) return null;
	if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
	if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return "image/png";
	if (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) return "image/webp";
	if (bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112) {
		const brand = String.fromCharCode(bytes[8] ?? 0, bytes[9] ?? 0, bytes[10] ?? 0, bytes[11] ?? 0);
		if ([
			"heic",
			"heix",
			"hevc",
			"hevx",
			"mif1",
			"msf1"
		].includes(brand)) return "image/heic";
	}
	return null;
}
function isHeicFile(file, headerBytes) {
	if (headerBytes && detectImageMagicMime(headerBytes) === "image/heic") return true;
	const mime = (file.type || "").toLowerCase();
	const name = (file.name || "").toLowerCase();
	return mime === "image/heic" || mime === "image/heif" || name.endsWith(".heic") || name.endsWith(".heif");
}
function isSupportedImageFile(file) {
	const mime = (file.type || "").toLowerCase();
	if (mime === "image/jpeg" || mime === "image/jpg" || mime === "image/png" || mime === "image/webp" || mime === "image/heic" || mime === "image/heif") return true;
	const name = (file.name || "").toLowerCase();
	return /\.(jpe?g|png|webp|heic|heif)$/.test(name);
}
function formatFileSize(bytes) {
	if (bytes < 1024) return `${bytes} Б`;
	if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} КБ`;
	return `${(bytes / 1048576).toFixed(1)} МБ`;
}
/**
* Extracts the Supabase Storage object path for the public `listing-photos` bucket.
* Returns null for any non-Supabase URL, private bucket, or path traversal attempt.
*/
function extractListingStoragePath(url) {
	if (!url) return null;
	try {
		const parsed = new URL(url);
		const marker = `/storage/v1/object/public/${SUPABASE_BUCKETS.listingPhotos}/`;
		const idx = parsed.pathname.indexOf(marker);
		if (idx === -1) return null;
		const rawPath = decodeURIComponent(parsed.pathname.slice(idx + marker.length));
		if (!rawPath || rawPath.includes("..") || rawPath.startsWith("/")) return null;
		return rawPath;
	} catch {
		return null;
	}
}
var heicConverterOverride = null;
async function readMagicBytes(blob) {
	const slice = blob.slice(0, 16);
	if (typeof slice.arrayBuffer === "function") {
		const buf = await slice.arrayBuffer();
		return new Uint8Array(buf);
	}
	if (typeof FileReader !== "undefined") {
		const buf = await new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(reader.result);
			reader.onerror = () => reject(reader.error ?? /* @__PURE__ */ new Error("FileReader error"));
			reader.readAsArrayBuffer(slice);
		});
		return new Uint8Array(buf);
	}
	const buf = await new Response(slice).arrayBuffer();
	return new Uint8Array(buf);
}
async function convertHeicToJpeg(file) {
	if (heicConverterOverride) return heicConverterOverride(file);
	try {
		const mod = await import("../_libs/heic2any.mjs").then((n) => /* @__PURE__ */ __toESM(n.t()));
		const converted = await (mod.default ?? mod)({
			blob: file,
			toType: "image/jpeg",
			quality: .9
		});
		return Array.isArray(converted) ? converted[0] : converted;
	} catch {
		throw new PhotoUploadError("heic_conversion_failed", "Не вдалося конвертувати HEIC/HEIF фото у браузері. Збережіть фото у форматі JPG або PNG і спробуйте ще раз.");
	}
}
async function optimizeImageBlob(blob, preferredMime) {
	if (typeof document === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return {
		blob,
		mimeType: preferredMime,
		width: 0,
		height: 0
	};
	if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "")) return {
		blob,
		mimeType: preferredMime,
		width: 0,
		height: 0
	};
	const objectUrl = URL.createObjectURL(blob);
	try {
		const img = await new Promise((resolve, reject) => {
			const el = new Image();
			el.onload = () => resolve(el);
			el.onerror = () => reject(/* @__PURE__ */ new Error("Пошкоджене зображення"));
			el.src = objectUrl;
		});
		const srcW = img.naturalWidth || img.width;
		const srcH = img.naturalHeight || img.height;
		if (!srcW || !srcH) throw new PhotoUploadError("invalid_format", "Файл не є коректним зображенням.");
		const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(srcW, srcH));
		const dstW = Math.max(1, Math.round(srcW * scale));
		const dstH = Math.max(1, Math.round(srcH * scale));
		const needsResize = scale < 1;
		const isHeavy = blob.size > 1887436.8;
		if (!needsResize && !isHeavy) return {
			blob,
			mimeType: preferredMime,
			width: srcW,
			height: srcH
		};
		const canvas = document.createElement("canvas");
		canvas.width = dstW;
		canvas.height = dstH;
		const ctx = canvas.getContext("2d");
		if (!ctx) return {
			blob,
			mimeType: preferredMime,
			width: srcW,
			height: srcH
		};
		ctx.drawImage(img, 0, 0, dstW, dstH);
		const targetMime = preferredMime === "image/webp" ? "image/webp" : "image/jpeg";
		const compressed = await new Promise((resolve) => canvas.toBlob(resolve, targetMime, JPEG_QUALITY));
		if (!compressed || compressed.size === 0) return {
			blob,
			mimeType: preferredMime,
			width: dstW,
			height: dstH
		};
		if (!needsResize && compressed.size >= blob.size) return {
			blob,
			mimeType: preferredMime,
			width: srcW,
			height: srcH
		};
		return {
			blob: compressed,
			mimeType: targetMime,
			width: dstW,
			height: dstH
		};
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}
async function bytesToBase64Header(blob) {
	const bytes = await readMagicBytes(blob);
	let bin = "";
	for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i] ?? 0);
	return btoa(bin);
}
async function verifyUploadWithServer(blob, mimeType, fileName) {
	try {
		const token = await getAccessToken();
		const headerBase64 = await bytesToBase64Header(blob);
		const res = await fetch("/api/uploads/validate", {
			method: "POST",
			headers: {
				"content-type": "application/json",
				...token ? { authorization: `Bearer ${token}` } : {}
			},
			body: JSON.stringify({
				fileName,
				mimeType,
				sizeBytes: blob.size,
				headerBase64
			})
		});
		if (res.status === 404 || res.status === 405 || res.status >= 500) return;
		const data = await res.json();
		if (!res.ok || data.valid === false) throw new PhotoUploadError("invalid_format", data.error || "Сервер відхилив файл: підтримуються лише JPG, PNG або WebP до 10 МБ.");
	} catch (err) {
		if (err instanceof PhotoUploadError) throw err;
	}
}
function mapSupabaseUploadError(err) {
	if (err instanceof PhotoUploadError) return err;
	const message = err instanceof Error ? err.message : typeof err === "object" && err !== null && "message" in err ? String(err.message ?? "") : "";
	const lower = message.toLowerCase();
	if (lower.includes("bucket not found") || lower.includes("not found")) return new PhotoUploadError("storage_not_activated", "Бакет Supabase Storage ще не створено. Виконайте SQL-міграцію 202604120004_storage_buckets.sql у Supabase.");
	if (lower.includes("row-level security") || lower.includes("unauthorized") || lower.includes("permission")) return new PhotoUploadError("permission_denied", "Недостатньо прав у Supabase Storage. Переконайтеся, що ви увійшли у підтверджений обліковий запис.");
	if (lower.includes("payload too large") || lower.includes("maximum allowed size")) return new PhotoUploadError("file_too_large", "Файл перевищує ліміт 10 МБ у Supabase Storage.");
	const classified = classifySupabaseError(err);
	if (classified.category === "invalid_url_path" || classified.category === "invalid_api_key" || classified.category === "not_configured") {
		recordSupabaseDiagnosticError("storage:upload", err);
		return new PhotoUploadError("storage_not_configured", classified.message);
	}
	if (classified.category === "timeout") {
		recordSupabaseDiagnosticError("storage:upload", err);
		return new PhotoUploadError("timeout", classified.message);
	}
	if (classified.category === "offline" || classified.category === "server_unreachable") {
		recordSupabaseDiagnosticError("storage:upload", err);
		return new PhotoUploadError("network_error", classified.message);
	}
	return new PhotoUploadError("unknown", message || "Не вдалося завантажити фото у Supabase Storage. Спробуйте ще раз.");
}
/**
* Validates, converts HEIC->JPG, optimizes, and uploads an image to Supabase Storage.
* Stores files strictly under `{uid}/{scope}/{timestamp}-{rand}.{ext}` for owner RLS isolation.
*/
async function uploadImageToSupabaseBucket(file, bucket, scopeId, onProgress) {
	const emit = (stage, percent, label) => {
		onProgress?.({
			stage,
			percent,
			label,
			progress: percent,
			message: label
		});
	};
	try {
		emit("validating", 5, "Перевіряємо формат і розмір файлу…");
		if (!isSupportedImageFile(file)) throw new PhotoUploadError("invalid_format", `Непідтримуваний формат файлу «${file.name}». Дозволені JPG, PNG, WebP та HEIC/HEIF.`);
		if (file.size <= 0) throw new PhotoUploadError("invalid_format", `Файл «${file.name}» порожній.`);
		if (file.size > 10485760) throw new PhotoUploadError("file_too_large", `Файл «${file.name}» (${formatFileSize(file.size)}) перевищує ліміт 10 МБ.`);
		const headerBytes = await readMagicBytes(file);
		const detectedSig = detectImageMagicMime(headerBytes);
		const looksHeic = isHeicFile(file, headerBytes);
		let workingBlob = file;
		let workingMime = "image/jpeg";
		let convertedFromHeic = false;
		if (looksHeic) {
			emit("converting_heic", 18, "Конвертуємо фото iPhone (HEIC) у JPG…");
			workingBlob = await convertHeicToJpeg(file);
			workingMime = "image/jpeg";
			convertedFromHeic = true;
		} else {
			if (!detectedSig || detectedSig === "image/heic") throw new PhotoUploadError("invalid_format", `Файл «${file.name}» не розпізнано як коректне зображення JPG, PNG або WebP.`);
			workingMime = detectedSig;
		}
		emit("optimizing", 36, "Оптимізуємо зображення для швидкого завантаження…");
		const optimized = await optimizeImageBlob(workingBlob, workingMime);
		if (optimized.blob.size > 10485760) throw new PhotoUploadError("file_too_large", `Навіть після стиснення файл «${file.name}» перевищує 10 МБ.`);
		emit("validating", 48, "Перевіряємо файл перед відправкою в хмару…");
		await verifyUploadWithServer(optimized.blob, optimized.mimeType, file.name);
		const user = await getCurrentAuthUser();
		if (!user) throw new PhotoUploadError("auth_required", "Увійдіть в акаунт, щоб завантажувати файли у Supabase Storage.");
		if (!user.emailVerified) throw new PhotoUploadError("email_unverified", "Підтвердьте електронну пошту перед завантаженням фотографій.");
		const client = getSupabaseBrowserClient();
		if (!client || !isSupabaseConfigured()) throw new PhotoUploadError("storage_not_activated", "Supabase Storage ще не підключено. Додайте VITE_SUPABASE_URL та VITE_SUPABASE_PUBLISHABLE_KEY у змінні середовища.");
		const ext = optimized.mimeType === "image/png" ? "png" : optimized.mimeType === "image/webp" ? "webp" : "jpg";
		const safeScope = (scopeId || "draft").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "draft";
		const randomSuffix = Math.random().toString(36).slice(2, 8);
		const storagePath = `${user.uid}/${safeScope}/${Date.now()}-${randomSuffix}.${ext}`;
		emit("uploading", 65, "Завантажуємо у Supabase Storage…");
		const uploadPromise = client.storage.from(bucket).upload(storagePath, optimized.blob, {
			contentType: optimized.mimeType,
			cacheControl: "31536000",
			upsert: false
		});
		const timeoutPromise = new Promise((_resolve, reject) => {
			setTimeout(() => {
				reject(new PhotoUploadError("timeout", "Час завантаження перевищено. Перевірте інтернет-з'єднання та спробуйте знову."));
			}, UPLOAD_TIMEOUT_MS);
		});
		const { error } = await Promise.race([uploadPromise, timeoutPromise]);
		if (error) throw mapSupabaseUploadError(error);
		let finalUrl = "";
		if (bucket === SUPABASE_BUCKETS.listingPhotos || bucket === SUPABASE_BUCKETS.userAvatars) {
			const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
			finalUrl = data.publicUrl;
		} else {
			const { data, error: signErr } = await client.storage.from(bucket).createSignedUrl(storagePath, 604800);
			if (signErr || !data?.signedUrl) throw mapSupabaseUploadError(signErr ?? /* @__PURE__ */ new Error("Не вдалося сформувати підписане посилання"));
			finalUrl = data.signedUrl;
		}
		emit("done", 100, "Фото успішно завантажено");
		return {
			url: finalUrl,
			bucket,
			storagePath,
			mimeType: optimized.mimeType,
			size: optimized.blob.size,
			width: optimized.width,
			height: optimized.height,
			convertedFromHeic
		};
	} catch (err) {
		const mapped = mapSupabaseUploadError(err);
		emit("error", 0, mapped.message);
		throw mapped;
	}
}
async function uploadListingPhoto(file, listingIdOrProgress, maybeProgress) {
	const listingId = typeof listingIdOrProgress === "string" ? listingIdOrProgress : "draft";
	const onProgress = typeof listingIdOrProgress === "function" ? listingIdOrProgress : maybeProgress;
	return uploadImageToSupabaseBucket(file, SUPABASE_BUCKETS.listingPhotos, listingId, onProgress);
}
/**
* Extracts Supabase Storage object path from a public URL and removes it if hosted in our Supabase project.
*/
async function deleteListingPhoto(url) {
	const client = getSupabaseBrowserClient();
	const baseUrl = getSupabaseUrl();
	if (!client || !baseUrl || !url) return;
	const objectPath = extractListingStoragePath(url);
	if (!objectPath) return;
	try {
		await client.storage.from(SUPABASE_BUCKETS.listingPhotos).remove([objectPath]);
	} catch {}
}
function clampNumber(val, min, max) {
	let next = val;
	if (typeof min === "number" && next < min) next = min;
	if (typeof max === "number" && next > max) next = max;
	return next;
}
function sanitizeDigits(raw) {
	const digits = raw.replace(/\D+/g, "");
	if (digits.length === 0) return "";
	return digits.replace(/^0+(?=\d)/, "");
}
/**
* Controlled integer input that allows free editing (backspace, delete,
* select-all replacement, clearing to empty while typing) without snapping
* mid-keystroke. Clamps and normalizes on blur or Enter.
*/
var NumericInput = import_react.forwardRef(function NumericInput({ value, onChange, min = 0, max, step = 1, emptyValue, onBlur, onFocus, onKeyDown, inputMode = "numeric", autoComplete = "off", ...rest }, ref) {
	const fallbackEmpty = emptyValue ?? min;
	const safeInitial = Number.isFinite(value) ? String(Math.trunc(value)) : String(fallbackEmpty);
	const [draft, setDraft] = import_react.useState(safeInitial);
	const isFocusedRef = import_react.useRef(false);
	const lastEmittedRef = import_react.useRef(Number.isFinite(value) ? Math.trunc(value) : fallbackEmpty);
	import_react.useEffect(() => {
		const normalizedProp = Number.isFinite(value) ? Math.trunc(value) : fallbackEmpty;
		if (!isFocusedRef.current) {
			lastEmittedRef.current = normalizedProp;
			setDraft(String(normalizedProp));
			return;
		}
		if (normalizedProp !== lastEmittedRef.current) {
			lastEmittedRef.current = normalizedProp;
			setDraft(String(normalizedProp));
		}
	}, [value, fallbackEmpty]);
	const commitDraft = import_react.useCallback((currentDraft) => {
		const cleaned = sanitizeDigits(currentDraft);
		const rawNumber = cleaned === "" ? fallbackEmpty : Number.parseInt(cleaned, 10);
		const clamped = clampNumber(Number.isFinite(rawNumber) ? rawNumber : fallbackEmpty, min, max);
		lastEmittedRef.current = clamped;
		setDraft(String(clamped));
		if (clamped !== value) onChange(clamped);
	}, [
		fallbackEmpty,
		max,
		min,
		onChange,
		value
	]);
	const handleChange = (e) => {
		const cleaned = sanitizeDigits(e.target.value);
		setDraft(cleaned);
		if (cleaned === "") return;
		const parsed = Number.parseInt(cleaned, 10);
		if (!Number.isFinite(parsed)) return;
		const bounded = typeof max === "number" && parsed > max ? max : parsed;
		if (bounded >= min) {
			lastEmittedRef.current = bounded;
			onChange(bounded);
		}
	};
	const handleFocus = (e) => {
		isFocusedRef.current = true;
		onFocus?.(e);
	};
	const handleBlur = (e) => {
		isFocusedRef.current = false;
		commitDraft(draft);
		onBlur?.(e);
	};
	const handleKeyDown = (e) => {
		if (e.key === "ArrowUp" || e.key === "ArrowDown") {
			e.preventDefault();
			const base = draft === "" ? fallbackEmpty : Number.parseInt(draft, 10);
			const next = clampNumber((Number.isFinite(base) ? base : fallbackEmpty) + (e.key === "ArrowUp" ? step : -step), min, max);
			lastEmittedRef.current = next;
			setDraft(String(next));
			if (next !== value) onChange(next);
		} else if (e.key === "Enter") commitDraft(draft);
		onKeyDown?.(e);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		...rest,
		ref,
		type: "text",
		inputMode,
		pattern: "[0-9]*",
		autoComplete,
		value: draft,
		onChange: handleChange,
		onFocus: handleFocus,
		onBlur: handleBlur,
		onKeyDown: handleKeyDown
	});
});
var ListingWizard_exports = /* @__PURE__ */ __exportAll({
	HostAddListingPage: () => HostAddListingPage,
	ListingWizard: () => ListingWizard,
	WIZARD_STEPS: () => WIZARD_STEPS
});
var WIZARD_STEPS = [
	"Основна інформація",
	"Місцезнаходження",
	"Фотографії",
	"Зручності",
	"Опис",
	"Правила проживання",
	"Ціна",
	"Календар доступності",
	"Перевірка та публікація"
];
function makeInitialDraft(existing) {
	if (existing && typeof existing === "object") {
		const rawStep = Number(existing.step);
		return {
			listingId: typeof existing.listingId === "string" ? existing.listingId : "",
			step: Number.isFinite(rawStep) ? Math.min(WIZARD_STEPS.length, Math.max(1, Math.round(rawStep))) : 1,
			agreed: Boolean(existing.agreed),
			savedAt: typeof existing.savedAt === "string" ? existing.savedAt : "",
			form: normalizeListingForm(existing.form)
		};
	}
	return {
		listingId: "",
		step: 1,
		agreed: false,
		savedAt: "",
		form: emptyForm()
	};
}
function ListingWizard({ expectedListingId, adminMode = false, returnTo = "/host/listings", onSaved, onExit } = {}) {
	const app = useApp();
	const navigate = useNavigate();
	const [draft, setDraft] = (0, import_react.useState)(() => {
		const initial = makeInitialDraft(app.draft);
		return expectedListingId ? {
			...initial,
			listingId: expectedListingId
		} : initial;
	});
	const draftRef = (0, import_react.useRef)(draft);
	draftRef.current = draft;
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [photoUrlInput, setPhotoUrlInput] = (0, import_react.useState)("");
	const fileInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!app.draft) return;
		if (expectedListingId && app.draft.listingId !== expectedListingId) return;
		if (app.draft.listingId !== draftRef.current.listingId) {
			const next = makeInitialDraft(app.draft);
			const enforced = expectedListingId ? {
				...next,
				listingId: expectedListingId
			} : next;
			draftRef.current = enforced;
			setDraft(enforced);
		}
	}, [app.draft, expectedListingId]);
	const step = Math.min(WIZARD_STEPS.length, Math.max(1, draft.step));
	const form = draft.form;
	const catDef = form.category ? CATEGORY_MAP[form.category] : null;
	const issues = (0, import_react.useMemo)(() => validateForm(form, app.settings), [form, app.settings]);
	const bookedDatesForListing = (0, import_react.useMemo)(() => {
		if (!draft.listingId) return [];
		const targetListing = app.listings.find((l) => l.id === draft.listingId);
		const activeStatuses = /* @__PURE__ */ new Set([
			"confirmed",
			"checked_in",
			"awaiting_stay_confirmation"
		]);
		const dates = /* @__PURE__ */ new Set();
		for (const b of app.bookings) {
			if (b.listingId !== draft.listingId) continue;
			if (!targetListing?.isTest && b.isTest) continue;
			if (!activeStatuses.has(b.status)) continue;
			for (let i = 0; i < b.nights; i += 1) dates.add(addDays(b.from, i));
		}
		return Array.from(dates).sort();
	}, [
		draft.listingId,
		app.listings,
		app.bookings
	]);
	const issuesByStep = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		for (const issue of issues) {
			const list = map.get(issue.step) ?? [];
			list.push(issue.text);
			map.set(issue.step, list);
		}
		return map;
	}, [issues]);
	const patchDraft = (updater) => {
		const computed = updater(draftRef.current);
		const next = expectedListingId ? {
			...computed,
			listingId: expectedListingId
		} : computed;
		draftRef.current = next;
		setDraft(next);
		saveDraft(next);
	};
	const patchForm = (patch) => {
		patchDraft((prev) => ({
			...prev,
			form: {
				...prev.form,
				...patch
			}
		}));
	};
	const setStep = (nextStep) => {
		const clamped = Math.min(WIZARD_STEPS.length, Math.max(1, nextStep));
		patchDraft((prev) => ({
			...prev,
			step: clamped
		}));
	};
	const handleSaveNow = async () => {
		setSaving(true);
		try {
			const currentDraft = expectedListingId ? {
				...draftRef.current,
				listingId: expectedListingId
			} : draftRef.current;
			const res = await saveDraftNow(currentDraft);
			setDraft((prev) => {
				const next = {
					...prev,
					...expectedListingId ? { listingId: expectedListingId } : {},
					savedAt: res.savedAt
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
	const handlePhotoUpload = async (files) => {
		if (!files || files.length === 0) return;
		setUploading(true);
		try {
			const uploadedUrls = [];
			for (const file of Array.from(files)) {
				const res = await uploadListingPhoto(file, draftRef.current.listingId || "draft");
				uploadedUrls.push(res.url);
			}
			patchForm({ photos: [...draftRef.current.form.photos, ...uploadedUrls].slice(0, app.settings.maxPhotos) });
			toast.success(`Завантажено фото: ${uploadedUrls.length}`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося завантажити фото");
		} finally {
			setUploading(false);
			if (fileInputRef.current) fileInputRef.current.value = "";
		}
	};
	const handleRemovePhoto = (url) => {
		patchForm({ photos: draftRef.current.form.photos.filter((p) => p !== url) });
		deleteListingPhoto(url);
	};
	const handlePublish = async () => {
		if (submitting) return;
		const currentDraft = expectedListingId ? {
			...draftRef.current,
			listingId: expectedListingId
		} : draftRef.current;
		const firstIssue = validateForm(currentDraft.form, app.settings)[0];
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
			await submitDraftAsync(currentDraft, { onBeforeClearDraft: () => {
				onSaved?.();
			} });
			toast.success(currentDraft.listingId ? "Зміни об'єкта збережено" : "Об'єкт успішно створено");
			if (returnTo) await navigate({ to: returnTo });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти об'єкт");
		} finally {
			setSubmitting(false);
		}
	};
	const enabledRegions = app.regions.filter((r) => r.enabled);
	const availableAmenities = catDef ? catDef.amenities : Object.keys(AMENITY_LABELS).slice(0, 16);
	const paymentMethods = form.acceptedPaymentMethods ?? ["cash", "card_to_owner"];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		"data-testid": adminMode ? "admin-listing-wizard" : "host-listing-wizard",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CabinetHeader, {
			title: adminMode ? "Редагування об'єкта (Адміністратор)" : draft.listingId ? "Редагування об'єкта" : "Новий об'єкт розміщення",
			subtitle: adminMode ? `Крок ${step} із ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step - 1]} · Власник об'єкта та всі бронювання зберігаються без змін` : `Крок ${step} із ${WIZARD_STEPS.length}: ${WIZARD_STEPS[step - 1]}`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => void handleSaveNow(),
					disabled: saving || submitting,
					children: [saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-3.5" }), "Зберегти чернетку"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					size: "sm",
					"data-testid": "wizard-exit-btn",
					onClick: () => {
						onExit?.();
						clearDraft();
						if (returnTo) navigate({ to: returnTo });
					},
					children: adminMode ? "До списку об'єктів" : "До об'єктів"
				})]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-6 lg:grid-cols-12",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "lg:col-span-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
					noPadding: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
						className: "divide-y divide-neutral-100",
						children: WIZARD_STEPS.map((label, idx) => {
							const n = idx + 1;
							const active = n === step;
							const hasIssue = (issuesByStep.get(n)?.length ?? 0) > 0;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStep(n),
								className: cn("flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-medium transition-colors", active ? "bg-[#0F4C45]/8 text-[#0F4C45]" : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex min-w-0 items-center gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: cn("grid size-5 shrink-0 place-items-center rounded-full text-[11px] tabular-nums", active ? "bg-[#0F4C45] text-white" : !hasIssue && n < 9 ? "bg-emerald-100 text-emerald-800" : "bg-neutral-100 text-neutral-600"),
										children: !hasIssue && n < step ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3" }) : n
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: label
									})]
								}), hasIssue && n !== 9 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "size-3.5 shrink-0 text-amber-600" })]
							}) }, label);
						})
					})
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-5 lg:col-span-9",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Panel, {
					title: `${step}. ${WIZARD_STEPS[step - 1]}`,
					children: [
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Категорія об'єкта",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid gap-2.5 sm:grid-cols-2",
										children: CATEGORIES.filter((c) => !app.disabledCategories.includes(c.id)).map((c) => {
											const selected = form.category === c.id;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => patchForm({ category: c.id }),
												className: cn("rounded-lg border p-3.5 text-left transition-colors", selected ? "border-[#0F4C45] bg-[#0F4C45]/5" : "border-neutral-200 hover:border-neutral-300"),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-semibold text-neutral-950",
													children: c.label
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs text-neutral-500",
													children: c.hint
												})]
											}, c.id);
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Назва об'єкта",
									hint: "Чітка та приваблива назва (від 6 символів)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: form.title,
										onChange: (e) => patchForm({ title: e.target.value }),
										placeholder: "Наприклад: Панорамний котедж у Верховині з терасою",
										className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Макс. гостей",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": "Макс. гостей",
												min: 1,
												max: 50,
												value: form.guests,
												onChange: (guests) => patchForm({ guests }),
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: catDef?.sleepsLabel ?? "Спальних місць",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": catDef?.sleepsLabel ?? "Спальних місць",
												min: 1,
												max: 50,
												value: form.sleeps,
												onChange: (sleeps) => patchForm({
													sleeps,
													beds: Math.max(1, sleeps)
												}),
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Спалень",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": "Спалень",
												min: 0,
												max: 30,
												value: form.bedrooms,
												onChange: (bedrooms) => patchForm({ bedrooms }),
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Санвузлів",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": "Санвузлів",
												min: 0,
												max: 20,
												value: form.bathrooms,
												onChange: (bathrooms) => patchForm({ bathrooms }),
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										})
									]
								})
							]
						}),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Область",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: form.region,
											onChange: (e) => patchForm({ region: e.target.value }),
											className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: "Оберіть область"
											}), enabledRegions.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: r.id,
												children: r.name
											}, r.id))]
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Населений пункт",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettlementPicker, {
											value: form.city,
											...form.region ? { regionId: form.region } : {},
											onChangeText: (city) => patchForm({ city }),
											onSelect: (s) => patchForm({
												city: s.name,
												region: s.regionId,
												lat: s.lat,
												lng: s.lng
											})
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Адреса або орієнтир",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: form.address,
										onChange: (e) => patchForm({ address: e.target.value }),
										placeholder: "вул. Лісова, 12",
										className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-2 text-xs font-medium text-neutral-700",
									children: "Точка на карті (клікніть або перетягніть маркер)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-72 overflow-hidden rounded-xl border border-neutral-200",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocationMap, {
										lat: form.lat,
										lng: form.lng,
										onChange: (lat, lng) => patchForm({
											lat,
											lng
										})
									})
								})] })
							]
						}),
						step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm font-semibold text-neutral-950",
										children: [
											"Завантажте фотографії (",
											form.photos.length,
											" / ",
											app.settings.maxPhotos,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 text-xs text-neutral-500",
										children: [
											"Мінімум ",
											app.settings.minPhotos,
											" якісних фото. Перше фото стане обкладинкою."
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											ref: fileInputRef,
											type: "file",
											accept: "image/*",
											multiple: true,
											className: "hidden",
											onChange: (e) => void handlePhotoUpload(e.target.files)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											className: "bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
											disabled: uploading,
											onClick: () => fileInputRef.current?.click(),
											children: [uploading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-4" }), "Обрати файли"]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col gap-2 sm:flex-row",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: photoUrlInput,
										onChange: (e) => setPhotoUrlInput(e.target.value),
										placeholder: "Або додайте URL фотографії (https://…)",
										className: cn("h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60", "min-w-0 flex-1")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										variant: "outline",
										className: "shrink-0",
										onClick: () => {
											const clean = photoUrlInput.trim();
											if (!clean.startsWith("http")) {
												toast.error("Вкажіть коректний URL (https://…)");
												return;
											}
											patchForm({ photos: [...form.photos, clean].slice(0, app.settings.maxPhotos) });
											setPhotoUrlInput("");
										},
										children: "Додати URL"
									})]
								}),
								form.photos.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid gap-3 sm:grid-cols-3",
									children: form.photos.map((url, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "group relative overflow-hidden rounded-lg border border-neutral-200",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoBox, {
											src: url,
											alt: `Фото ${idx + 1}`,
											className: "h-36 w-full"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between bg-white px-2.5 py-1.5 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-neutral-600",
												children: idx === 0 ? "Обкладинка" : `Фото #${idx + 1}`
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleRemovePhoto(url),
												className: "text-red-700 hover:text-red-800",
												"aria-label": "Видалити фото",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
											})]
										})]
									}, url + idx))
								})
							]
						}),
						step === 4 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-neutral-500",
								children: "Оберіть доступні зручності для гостей (мінімум 1)."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3",
								children: availableAmenities.map((code) => {
									const checked = form.amenities.includes(code);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: cn("flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors", checked ? "border-[#0F4C45] bg-[#0F4C45]/5 text-neutral-950" : "border-neutral-200 text-neutral-700 hover:bg-neutral-50"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked,
											onChange: () => patchForm({ amenities: checked ? form.amenities.filter((a) => a !== code) : [...form.amenities, code] }),
											className: "size-4 accent-[#0F4C45]"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: AMENITY_LABELS[code] ?? code })]
									}, code);
								})
							})]
						}),
						step === 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Детальний опис об'єкта",
								hint: `Мінімум ${app.settings.minDescription} символів (зараз: ${form.description.trim().length})`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 7,
									value: form.description,
									onChange: (e) => patchForm({ description: e.target.value }),
									placeholder: "Опишіть простір, краєвид, особливості заїзду та що знаходиться поруч…",
									className: "w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
								})
							}), catDef && catDef.features.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Особливості локації",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-2",
									children: catDef.features.map((feat) => {
										const active = form.features.includes(feat);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => patchForm({ features: active ? form.features.filter((f) => f !== feat) : [...form.features, feat] }),
											className: cn("rounded-md border px-3 py-1.5 text-xs font-medium transition-colors", active ? "border-[#0F4C45] bg-[#0F4C45] text-white" : "border-neutral-200 text-neutral-700 hover:bg-neutral-50"),
											children: feat
										}, feat);
									})
								})
							})]
						}),
						step === 6 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Час заїзду",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												value: form.checkIn,
												onChange: (e) => patchForm({ checkIn: e.target.value }),
												placeholder: "14:00",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Час виїзду",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												value: form.checkOut,
												onChange: (e) => patchForm({ checkOut: e.target.value }),
												placeholder: "11:00",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Мін. кількість ночей",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": "Мін. кількість ночей",
												min: 1,
												max: 30,
												value: form.minNights,
												onChange: (minNights) => patchForm({ minNights }),
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Умови скасування",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid gap-2.5 sm:grid-cols-3",
										children: Object.keys(CANCELLATION).map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => patchForm({ cancellation: key }),
											className: cn("rounded-lg border p-3.5 text-left transition-colors", form.cancellation === key ? "border-[#0F4C45] bg-[#0F4C45]/5" : "border-neutral-200 hover:border-neutral-300"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-semibold text-neutral-950",
												children: CANCELLATION[key].label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-xs leading-relaxed text-neutral-500",
												children: CANCELLATION[key].text
											})]
										}, key))
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Способи прямої оплати власнику",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-2",
										children: DIRECT_PAYMENT_METHODS.map((m) => {
											const active = paymentMethods.includes(m.id);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex cursor-pointer items-center gap-2.5 rounded-lg border border-neutral-200 px-3.5 py-2.5 text-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: active,
													onChange: () => {
														const next = active ? paymentMethods.filter((x) => x !== m.id) : [...paymentMethods, m.id];
														patchForm({ acceptedPaymentMethods: next.length > 0 ? next : ["cash"] });
													},
													className: "size-4 accent-[#0F4C45]"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: m.label })]
											}, m.id);
										})
									})
								})
							]
						}),
						step === 7 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Базова ціна за ніч",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": "Базова ціна за ніч",
												min: 0,
												max: 1e7,
												emptyValue: 0,
												value: form.price,
												onChange: (price) => patchForm({ price }),
												placeholder: "0",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Валюта",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: form.currency,
												onChange: (e) => patchForm({ currency: e.target.value }),
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "UAH",
														children: "UAH (₴)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "USD",
														children: "USD ($)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "EUR",
														children: "EUR (€)"
													})
												]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											label: "Застава (опційно)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
												"aria-label": "Застава (опційно)",
												min: 0,
												max: 1e7,
												emptyValue: 0,
												value: form.deposit,
												onChange: (deposit) => patchForm({ deposit }),
												placeholder: "0",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Включено гостей у базову ціну",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
											"aria-label": "Включено гостей у базову ціну",
											min: 1,
											max: 50,
											value: form.includedGuests,
											onChange: (includedGuests) => patchForm({ includedGuests }),
											className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Доплата за додаткового гостя / ніч",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumericInput, {
											"aria-label": "Доплата за додаткового гостя / ніч",
											min: 0,
											max: 1e6,
											emptyValue: 0,
											value: form.extraGuestFee,
											onChange: (extraGuestFee) => patchForm({ extraGuestFee }),
											placeholder: "0",
											className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600",
									children: [
										"Гість сплачує повну вартість проживання напряму вам. Комісія ROVVELA",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-neutral-950",
											children: [app.settings.commissionPct, "%"]
										}),
										" ",
										"нараховується лише після завершення та підтвердження проживання."
									]
								})
							]
						}),
						step === 8 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-neutral-600",
								children: "Натисніть на дати, які ви хочете закрити для бронювання. Ви також зможете змінювати їх будь-коли у розділі «Календар»."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateGrid, {
								mode: "owner",
								blocked: form.blockedDates,
								occupied: bookedDatesForListing,
								currency: form.currency,
								onToggle: (date) => {
									if (bookedDatesForListing.includes(date)) return;
									const exists = form.blockedDates.includes(date);
									patchForm({ blockedDates: exists ? form.blockedDates.filter((d) => d !== date) : [...form.blockedDates, date].sort() });
								}
							})]
						}),
						step === 9 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								issues.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-amber-200 bg-amber-50 p-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-amber-900",
										children: "Перед публікацією заповніть обов'язкові поля:"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-2 space-y-1.5 text-xs text-amber-800",
										children: issues.map((issue, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["• ", issue.text] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setStep(issue.step),
												className: "shrink-0 font-semibold underline",
												children: ["Крок ", issue.step]
											})]
										}, i))
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Усі обов'язкові дані заповнено — об'єкт готовий до публікації." })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-4 rounded-xl border border-neutral-200 p-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-neutral-500",
											children: "Об'єкт"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 font-semibold text-neutral-950",
											children: form.title || "Без назви"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-xs text-neutral-600",
											children: [
												catDef?.label ?? "Категорія не обрана",
												" · ",
												form.city || "Місто не вказано"
											]
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-neutral-500",
											children: "Умови та ціна"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 font-semibold text-neutral-950 tabular-nums",
											children: [money(form.price, form.currency), " / ніч"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-xs text-neutral-600",
											children: [
												"До ",
												form.guests,
												" гостей · мін. ",
												form.minNights,
												" ночей · фото:",
												" ",
												form.photos.length
											]
										})
									] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: draft.agreed,
										onChange: (e) => patchDraft((prev) => ({
											...prev,
											agreed: e.target.checked
										})),
										className: "mt-0.5 size-4 accent-[#0F4C45]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Підтверджую достовірність інформації, фотографій та цін, а також погоджуюсь із правилами публікації та комісією ROVVELA ",
										app.settings.commissionPct,
										"% за підтверджені проживання."
									] })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								disabled: step === 1 || submitting,
								onClick: () => setStep(step - 1),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " Назад"]
							}), step < WIZARD_STEPS.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								className: "bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
								onClick: () => setStep(step + 1),
								children: ["Далі ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								disabled: submitting,
								className: "bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
								onClick: () => void handlePublish(),
								children: [submitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }), draft.listingId ? "Зберегти зміни" : "Опублікувати об'єкт"]
							})]
						})
					]
				})
			})]
		})]
	});
}
function HostAddListingPage() {
	const app = useApp();
	(0, import_react.useEffect)(() => {
		if (app.draft && app.draft.listingId) clearDraft();
	}, [app.draft]);
	if (app.draft?.listingId) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-[30vh] items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-7 w-7 animate-spin rounded-full border-2 border-[#085C5E]/20 border-t-[#085C5E]" })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingWizard, {}, "new-listing");
}
//#endregion
export { ListingWizard_Ct7gBOZ__exports as n, ListingWizard as t };
