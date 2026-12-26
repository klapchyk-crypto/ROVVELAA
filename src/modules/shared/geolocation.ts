import {
  defaultRadiusForSettlement,
  findNearestSettlement,
  loadUkraineGeoCatalog,
  type GeoSettlement,
  type UkraineGeoIndex,
} from "./ukraine-geo";

export type GeolocationSource = "gps" | "ip";

export interface StoredUserLocation {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  source?: GeolocationSource;
  approximate?: boolean;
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
      source: GeolocationSource;
      approximate: boolean;
      message: string;
    }
  | {
      ok: false;
      reason: GeolocationFailureReason;
      blockedByPolicy?: boolean;
      message: string;
    };

export const GPS_GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 15_000,
  maximumAge: 0,
};

export const GEOLOCATION_MESSAGES = {
  detecting: "Визначаємо ваше місцезнаходження…",
  detected: "Ваше місцезнаходження визначено.",
  ipFallback: "Визначено приблизне місцезнаходження за IP-адресою",
  permissionDenied:
    "Надайте дозвіл браузеру на доступ до геолокації для точного визначення місцезнаходження.",
  policyBlocked:
    "Надайте дозвіл браузеру на доступ до геолокації або відкрийте сайт в окремій вкладці.",
  unsupported: "Ваш браузер не підтримує визначення місцезнаходження.",
  insecureContext: "Геолокація працює лише через захищене з'єднання HTTPS.",
  timeout: "Час очікування геолокації вичерпано. Перевірте GPS і спробуйте ще раз.",
  positionUnavailable:
    "Не вдалося визначити координати пристрою. Перевірте геолокацію або інтернет.",
  unknown: "Не вдалося визначити ваше місцезнаходження. Спробуйте ще раз.",
} as const;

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

function isEmbeddedIframeContext(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isPolicyBlockedGeolocationError(err: unknown): boolean {
  const msg = String((err as GeolocationPositionError | undefined)?.message ?? "").toLowerCase();
  if (
    msg.includes("permissions policy") ||
    msg.includes("feature policy") ||
    msg.includes("disabled in this document") ||
    msg.includes("has been blocked")
  ) {
    return true;
  }
  return isEmbeddedIframeContext();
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
      message: GEOLOCATION_MESSAGES.unsupported,
    };
  }

  if (typeof window !== "undefined" && window.isSecureContext === false && !isLocalhostHost()) {
    return {
      ok: false,
      reason: "insecure_context",
      message: GEOLOCATION_MESSAGES.insecureContext,
    };
  }

  let position: GeolocationPosition;
  try {
    // Stage 1 (primary): High-accuracy browser GPS / Geolocation API
    position = await getCurrentPositionOnce(GPS_GEOLOCATION_OPTIONS);
  } catch (firstErr) {
    const code = (firstErr as GeolocationPositionError | undefined)?.code;
    if (code === 1) {
      const blockedByPolicy = isPolicyBlockedGeolocationError(firstErr);
      return {
        ok: false,
        reason: "permission_denied",
        blockedByPolicy,
        message: blockedByPolicy
          ? GEOLOCATION_MESSAGES.policyBlocked
          : GEOLOCATION_MESSAGES.permissionDenied,
      };
    }

    // Stage 2: Fresh network-assisted browser geolocation fallback when indoor GPS times out
    try {
      position = await getCurrentPositionOnce({
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 0,
      });
    } catch (secondErr) {
      const retryCode = (secondErr as GeolocationPositionError | undefined)?.code;
      if (retryCode === 1) {
        const blockedByPolicy = isPolicyBlockedGeolocationError(secondErr);
        return {
          ok: false,
          reason: "permission_denied",
          blockedByPolicy,
          message: blockedByPolicy
            ? GEOLOCATION_MESSAGES.policyBlocked
            : GEOLOCATION_MESSAGES.permissionDenied,
        };
      }
      if (retryCode === 3) {
        return {
          ok: false,
          reason: "timeout",
          message: GEOLOCATION_MESSAGES.timeout,
        };
      }
      if (retryCode === 2) {
        return {
          ok: false,
          reason: "position_unavailable",
          message: GEOLOCATION_MESSAGES.positionUnavailable,
        };
      }
      return {
        ok: false,
        reason: "unknown",
        message: GEOLOCATION_MESSAGES.unknown,
      };
    }
  }

  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return {
      ok: false,
      reason: "position_unavailable",
      message: GEOLOCATION_MESSAGES.positionUnavailable,
    };
  }

  const accuracyMeters = Number.isFinite(position.coords.accuracy)
    ? position.coords.accuracy
    : undefined;

  return resolveSettlementFromCoordinates(lat, lng, accuracyMeters, opts, {
    approximate: false,
  });
}

async function resolveSettlementFromCoordinates(
  lat: number,
  lng: number,
  accuracyMeters: number | undefined,
  opts: {
    geoIndex?: UkraineGeoIndex | null;
    disabledRegions?: string[];
  },
  extra?: {
    approximate?: boolean;
    cityHint?: string;
  },
): Promise<GeolocationResolution> {
  const approximate = Boolean(extra?.approximate);
  const source: GeolocationSource = approximate ? "ip" : "gps";
  const label = approximate ? "Приблизно за IP" : "Ви тут";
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
    const location: StoredUserLocation = {
      lat,
      lng,
      ...(accuracyMeters !== undefined ? { accuracyMeters } : {}),
      source,
      approximate,
      label,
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
      source,
      approximate,
      message: approximate
        ? GEOLOCATION_MESSAGES.ipFallback
        : GEOLOCATION_MESSAGES.detected,
    };
  }

  const fallbackName = extra?.cityHint?.trim() || (await reverseGeocodeFallback(lat, lng));
  const location: StoredUserLocation = {
    lat,
    lng,
    ...(accuracyMeters !== undefined ? { accuracyMeters } : {}),
    source,
    approximate,
    label,
    ...(fallbackName ? { settlementName: fallbackName } : {}),
    detectedAt: Date.now(),
  };
  saveStoredUserLocation(location);

  return {
    ok: true,
    location,
    inUkraine: false,
    source,
    approximate,
    message: approximate
      ? GEOLOCATION_MESSAGES.ipFallback
      : GEOLOCATION_MESSAGES.detected,
  };
}

/**
 * Fallback approximate IP-based geolocation via `/api/geo/ip-locate` when browser GPS
 * is blocked (e.g., in an embedded preview iframe, denied permission, or indoor timeout).
 */
export async function detectApproximateLocationByIp(opts: {
  geoIndex?: UkraineGeoIndex | null;
  disabledRegions?: string[];
} = {}): Promise<GeolocationResolution> {
  if (typeof fetch !== "function") {
    return {
      ok: false,
      reason: "position_unavailable",
      message: "Не вдалося визначити місцезнаходження.",
    };
  }

  try {
    const controller = new AbortController();
    const timer =
      typeof window !== "undefined" ? window.setTimeout(() => controller.abort(), 3500) : null;
    const res = await fetch("/api/geo/ip-locate", {
      signal: controller.signal,
      headers: { accept: "application/json" },
    });
    if (timer !== null && typeof window !== "undefined") window.clearTimeout(timer);
    if (!res.ok) {
      return {
        ok: false,
        reason: "position_unavailable",
        message: "Не вдалося визначити приблизне місцезнаходження.",
      };
    }
    const payload = (await res.json()) as {
      ok?: boolean;
      lat?: number;
      lng?: number;
      city?: string;
    };
    if (
      !payload?.ok ||
      typeof payload.lat !== "number" ||
      typeof payload.lng !== "number" ||
      !Number.isFinite(payload.lat) ||
      !Number.isFinite(payload.lng) ||
      (payload.lat === 0 && payload.lng === 0)
    ) {
      return {
        ok: false,
        reason: "position_unavailable",
        message: "Не вдалося визначити приблизне місцезнаходження.",
      };
    }

    return resolveSettlementFromCoordinates(payload.lat, payload.lng, 5000, opts, {
      approximate: true,
      cityHint: typeof payload.city === "string" ? payload.city : undefined,
    });
  } catch {
    return {
      ok: false,
      reason: "position_unavailable",
      message: "Не вдалося визначити приблизне місцезнаходження.",
    };
  }
}
