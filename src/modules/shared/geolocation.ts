import {
  defaultRadiusForSettlement,
  findNearestSettlement,
  loadUkraineGeoCatalog,
  settlementShortType,
  type GeoSettlement,
  type UkraineGeoIndex,
} from "./ukraine-geo";

export interface StoredUserLocation {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  label: string;
  settlementName?: string;
  settlementCode?: string;
  settlementType?: GeoSettlement["type"];
  radiusKm?: number;
  distanceKm?: number;
  detectedAt: number;
}

export interface StoredSearchContext {
  q?: string;
  geo?: string;
  radius?: number;
  from?: string;
  to?: string;
  guests?: number;
  adults?: number;
  children?: number;
  infants?: number;
  view?: "list";
  cat?: string;
}

export type GeolocationFailureReason =
  | "unsupported"
  | "insecure_context"
  | "permission_denied"
  | "position_unavailable"
  | "timeout"
  | "unknown";

export type GeolocationResolution =
  | {
      ok: true;
      location: StoredUserLocation;
      inUkraine: boolean;
      message: string;
    }
  | {
      ok: false;
      reason: GeolocationFailureReason;
      message: string;
    };

const USER_LOCATION_KEY = "rovvela_user_location_v1";
const SEARCH_CONTEXT_KEY = "rovvela_active_search_v1";
const LOCATION_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function readStoredUserLocation(): StoredUserLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(USER_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredUserLocation;
    if (
      typeof parsed?.lat !== "number" ||
      typeof parsed?.lng !== "number" ||
      !Number.isFinite(parsed.lat) ||
      !Number.isFinite(parsed.lng)
    ) {
      return null;
    }
    if (typeof parsed.detectedAt === "number" && Date.now() - parsed.detectedAt > LOCATION_TTL_MS) {
      window.sessionStorage.removeItem(USER_LOCATION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredUserLocation(loc: StoredUserLocation | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!loc) {
      window.sessionStorage.removeItem(USER_LOCATION_KEY);
    } else {
      window.sessionStorage.setItem(USER_LOCATION_KEY, JSON.stringify(loc));
    }
  } catch {
    // ignore private browsing quota errors
  }
}

export function readActiveSearchContext(): StoredSearchContext {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(SEARCH_CONTEXT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredSearchContext;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveActiveSearchContext(ctx: StoredSearchContext): void {
  if (typeof window === "undefined") return;
  try {
    const hasValues = Object.values(ctx).some(
      (v) => v !== undefined && v !== "" && v !== 0 && v !== null,
    );
    if (!hasValues) {
      window.sessionStorage.removeItem(SEARCH_CONTEXT_KEY);
    } else {
      window.sessionStorage.setItem(SEARCH_CONTEXT_KEY, JSON.stringify(ctx));
    }
  } catch {
    // ignore storage errors
  }
}

function getCurrentPositionOnce(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function isLocalhostHost(): boolean {
  if (typeof window === "undefined") return true;
  const host = window.location.hostname.toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

async function reverseGeocodeFallback(lat: number, lng: number): Promise<string> {
  if (typeof fetch !== "function") return "";
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&accept-language=uk`,
      { signal: controller.signal },
    );
    window.clearTimeout(timer);
    if (!res.ok) return "";
    const data = (await res.json()) as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        hamlet?: string;
        municipality?: string;
        state?: string;
      };
    };
    return (
      data.address?.city ??
      data.address?.town ??
      data.address?.village ??
      data.address?.hamlet ??
      data.address?.municipality ??
      data.address?.state ??
      ""
    );
  } catch {
    return "";
  }
}

/**
 * Unified cross-device user geolocation service (Desktop, iPhone Safari, Android Chrome).
 * 1. Validates browser support & secure HTTPS context.
 * 2. Requests GPS position with progressive fallback to network accuracy if indoor GPS times out.
 * 3. Resolves coordinates to the nearest Ukrainian settlement (with Nominatim fallback outside Ukraine).
 * 4. Persists the resolved location in sessionStorage so Map, List, Search, and Listing pages stay in sync.
 */
export async function detectUserLocationAndSettlement(opts: {
  geoIndex?: UkraineGeoIndex | null;
  disabledRegions?: string[];
} = {}): Promise<GeolocationResolution> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return {
      ok: false,
      reason: "unsupported",
      message: "Ваш браузер не підтримує визначення місцезнаходження.",
    };
  }

  if (typeof window !== "undefined" && window.isSecureContext === false && !isLocalhostHost()) {
    return {
      ok: false,
      reason: "insecure_context",
      message: "Геолокація працює лише через захищене з'єднання HTTPS.",
    };
  }

  let position: GeolocationPosition;
  try {
    // Stage 1: Accurate GPS / Wi-Fi fix (works well on iOS & Android outdoors/Wi-Fi)
    position = await getCurrentPositionOnce({
      enableHighAccuracy: true,
      timeout: 9000,
      maximumAge: 60_000,
    });
  } catch (firstErr) {
    const code = (firstErr as GeolocationPositionError | undefined)?.code;
    if (code === 1) {
      return {
        ok: false,
        reason: "permission_denied",
        message:
          "Доступ до геолокації заборонено. Дозвольте визначення місцезнаходження в налаштуваннях браузера.",
      };
    }

    // Stage 2: Automatic fallback for indoor iPhone Safari / desktop browsers without GPS
    try {
      position = await getCurrentPositionOnce({
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 300_000,
      });
    } catch (secondErr) {
      const retryCode = (secondErr as GeolocationPositionError | undefined)?.code;
      if (retryCode === 1) {
        return {
          ok: false,
          reason: "permission_denied",
          message:
            "Доступ до геолокації заборонено. Дозвольте визначення місцезнаходження в налаштуваннях браузера.",
        };
      }
      if (retryCode === 3) {
        return {
          ok: false,
          reason: "timeout",
          message: "Час очікування геолокації вичерпано. Перевірте GPS і спробуйте ще раз.",
        };
      }
      if (retryCode === 2) {
        return {
          ok: false,
          reason: "position_unavailable",
          message: "Не вдалося визначити координати. Перевірте геолокацію пристрою або інтернет.",
        };
      }
      return {
        ok: false,
        reason: "unknown",
        message: "Не вдалося визначити ваше місцезнаходження. Спробуйте ще раз.",
      };
    }
  }

  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  const accuracyMeters = Number.isFinite(position.coords.accuracy)
    ? position.coords.accuracy
    : undefined;

  const activeIndex = opts.geoIndex ?? (await loadUkraineGeoCatalog().catch(() => null));
  const nearest = activeIndex
    ? findNearestSettlement(activeIndex, lat, lng, {
        maxRadiusKm: 120,
        disabledRegions: opts.disabledRegions,
      })
    : null;

  if (nearest) {
    const s = nearest.settlement;
    const radiusKm = Math.max(25, defaultRadiusForSettlement(s.type));
    const prefix = s.type ? `${settlementShortType(s.type)} ` : "";
    const distText = nearest.distanceKm >= 0.5 ? ` (${nearest.distanceKm} км від вас)` : "";
    const location: StoredUserLocation = {
      lat,
      lng,
      ...(accuracyMeters !== undefined ? { accuracyMeters } : {}),
      label: "Ви тут",
      settlementName: s.name,
      settlementCode: s.code,
      settlementType: s.type,
      radiusKm,
      distanceKm: nearest.distanceKm,
      detectedAt: Date.now(),
    };
    saveStoredUserLocation(location);
    return {
      ok: true,
      location,
      inUkraine: true,
      message: `Визначено місцезнаходження: ${prefix}${s.name}${distText}`,
    };
  }

  const fallbackName = await reverseGeocodeFallback(lat, lng);
  const location: StoredUserLocation = {
    lat,
    lng,
    ...(accuracyMeters !== undefined ? { accuracyMeters } : {}),
    label: "Ви тут",
    ...(fallbackName ? { settlementName: fallbackName } : {}),
    detectedAt: Date.now(),
  };
  saveStoredUserLocation(location);

  return {
    ok: true,
    location,
    inUkraine: false,
    message: fallbackName
      ? `Визначено: ${fallbackName}. Каталог ROVVELA охоплює житло по всій Україні.`
      : "Координати визначено. Оберіть населений пункт в Україні для пошуку житла.",
  };
}
