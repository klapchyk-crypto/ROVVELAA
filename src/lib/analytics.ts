/**
 * Optional Google Analytics 4 (GA4) & Google Tag Manager (GTM) integration
 * with Google Consent Mode v2 (GDPR & Ukraine compliant).
 *
 * Security & Privacy guarantees:
 * - Zero scripts are loaded if VITE_GA_MEASUREMENT_ID and VITE_GTM_ID are unset or invalid.
 * - No fake or placeholder tracking IDs exist anywhere in code.
 * - Analytics storage defaults to DENIED and scripts are ONLY injected after explicit
 *   user consent (`cookiePreferences.analytics === true`).
 * - Withdrawing consent immediately updates Consent Mode v2 to `denied`.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __rovvelaGaLoaded?: boolean;
    __rovvelaGtmLoaded?: boolean;
  }
}

const GA4_ID_REGEX = /^G-[A-Z0-9]{6,20}$/;
const GTM_ID_REGEX = /^GTM-[A-Z0-9]{5,20}$/;

export interface AnalyticsRuntimeConfig {
  gaMeasurementId: string;
  gtmId: string;
}

export function getAnalyticsConfig(
  overrides?: Partial<AnalyticsRuntimeConfig>,
): AnalyticsRuntimeConfig {
  const rawGa = (
    overrides?.gaMeasurementId ??
    (typeof import.meta !== "undefined"
      ? String(import.meta.env?.["VITE_GA_MEASUREMENT_ID"] ?? "")
      : "")
  ).trim();
  const rawGtm = (
    overrides?.gtmId ??
    (typeof import.meta !== "undefined" ? String(import.meta.env?.["VITE_GTM_ID"] ?? "") : "")
  ).trim();

  return {
    gaMeasurementId: GA4_ID_REGEX.test(rawGa) ? rawGa : "",
    gtmId: GTM_ID_REGEX.test(rawGtm) ? rawGtm : "",
  };
}

export function isAnalyticsConfigured(overrides?: Partial<AnalyticsRuntimeConfig>): boolean {
  const cfg = getAnalyticsConfig(overrides);
  return Boolean(cfg.gaMeasurementId || cfg.gtmId);
}

function ensureGtagStub(): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
}

function injectScriptOnce(id: string, src: string): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

/**
 * Applies Google Consent Mode v2 state and loads GA4/GTM scripts ONLY when:
 * 1. A valid real measurement/container ID is provided via env vars; AND
 * 2. The user explicitly granted analytics consent (`analyticsGranted === true`).
 */
export function syncAnalyticsConsent(
  analyticsGranted: boolean,
  overrides?: Partial<AnalyticsRuntimeConfig>,
): boolean {
  if (typeof window === "undefined") return false;
  const cfg = getAnalyticsConfig(overrides);
  if (!cfg.gaMeasurementId && !cfg.gtmId) {
    return false;
  }

  ensureGtagStub();

  const consentState = {
    analytics_storage: analyticsGranted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  };

  if (!window.__rovvelaGaLoaded && !window.__rovvelaGtmLoaded) {
    window.gtag?.("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      wait_for_update: 500,
    });
  }

  window.gtag?.("consent", "update", consentState);

  if (!analyticsGranted) {
    return false;
  }

  if (cfg.gaMeasurementId && !window.__rovvelaGaLoaded) {
    window.__rovvelaGaLoaded = true;
    window.gtag?.("js", new Date());
    window.gtag?.("config", cfg.gaMeasurementId, {
      anonymize_ip: true,
      send_page_view: false,
    });
    injectScriptOnce(
      "rovvela-ga4-script",
      `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.gaMeasurementId)}`,
    );
  }

  if (cfg.gtmId && !window.__rovvelaGtmLoaded) {
    window.__rovvelaGtmLoaded = true;
    window.dataLayer?.push({
      "gtm.start": Date.now(),
      event: "gtm.js",
    });
    injectScriptOnce(
      "rovvela-gtm-script",
      `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(cfg.gtmId)}`,
    );
  }

  return true;
}

/**
 * Sends a SPA pageview event to GA4/GTM ONLY if analytics consent was granted and configured.
 */
export function trackPageView(
  pathname: string,
  analyticsGranted: boolean,
  overrides?: Partial<AnalyticsRuntimeConfig>,
): void {
  if (typeof window === "undefined" || !analyticsGranted) return;
  const cfg = getAnalyticsConfig(overrides);
  if (!cfg.gaMeasurementId && !cfg.gtmId) return;

  if (cfg.gaMeasurementId && window.__rovvelaGaLoaded && typeof window.gtag === "function") {
    window.gtag("event", "page_view", {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  } else if (cfg.gtmId && window.__rovvelaGtmLoaded) {
    window.dataLayer?.push({
      event: "page_view",
      page_path: pathname,
      page_title: document.title,
    });
  }
}
