import { useSyncExternalStore } from "react";
import { syncAnalyticsConsent } from "@/lib/analytics";
import { CURRENT_LEGAL_VERSION } from "./legal-defaults";

export interface CookiePreferences {
  necessary: true;
  functional: boolean;
  /** Optional aggregated analytics (GA4 / GTM). Strictly OFF by default until explicit user consent. */
  analytics: boolean;
  /** Explicitly false: ROVVELA currently does not use third-party advertising trackers. */
  marketing: false;
  decided: boolean;
  updatedAt: string | null;
  policyVersion: string;
}

const STORAGE_KEY = "rovvela_cookie_consent_v1";

const DEFAULT_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  decided: false,
  updatedAt: null,
  policyVersion: CURRENT_LEGAL_VERSION,
};

let currentPreferences: CookiePreferences = readStoredPreferences();
let modalOpen = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function readStoredPreferences(): CookiePreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    return {
      necessary: true,
      functional: Boolean(parsed.functional),
      analytics: Boolean(parsed.analytics),
      marketing: false,
      decided: Boolean(parsed.decided),
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
      policyVersion:
        typeof parsed.policyVersion === "string" ? parsed.policyVersion : CURRENT_LEGAL_VERSION,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function writeStoredPreferences(next: CookiePreferences) {
  currentPreferences = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      // If user withdraws optional functional storage, clear optional recently viewed cache.
      if (!next.functional) {
        window.localStorage.removeItem("rovvela_recently_viewed");
      }
    } catch {
      // ignore storage quota errors
    }
    syncAnalyticsConsent(next.analytics);
  }
  emit();
}

export function getCookiePreferences(): CookiePreferences {
  return currentPreferences;
}

export function saveCookiePreferences(options: {
  functional: boolean;
  analytics?: boolean;
}): CookiePreferences {
  const next: CookiePreferences = {
    necessary: true,
    functional: Boolean(options.functional),
    analytics: Boolean(options.analytics),
    marketing: false,
    decided: true,
    updatedAt: new Date().toISOString(),
    policyVersion: CURRENT_LEGAL_VERSION,
  };
  writeStoredPreferences(next);
  modalOpen = false;
  emit();
  return next;
}

export function withdrawOptionalCookieConsent(): CookiePreferences {
  return saveCookiePreferences({ functional: false, analytics: false });
}

export function openCookiePreferencesModal() {
  modalOpen = true;
  emit();
}

export function closeCookiePreferencesModal() {
  modalOpen = false;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCookieConsent() {
  const preferences = useSyncExternalStore(
    subscribe,
    () => currentPreferences,
    () => DEFAULT_PREFERENCES,
  );
  const isModalOpen = useSyncExternalStore(
    subscribe,
    () => modalOpen,
    () => false,
  );
  return {
    preferences,
    isModalOpen,
    openModal: openCookiePreferencesModal,
    closeModal: closeCookiePreferencesModal,
    savePreferences: saveCookiePreferences,
    withdrawOptional: withdrawOptionalCookieConsent,
  };
}
