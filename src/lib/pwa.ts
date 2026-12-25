import { useEffect, useState, useSyncExternalStore } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface PwaSnapshot {
  installPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  updateReady: boolean;
  waitingWorker: ServiceWorker | null;
  registration: ServiceWorkerRegistration | null;
}

const listeners = new Set<() => void>();

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

let pwaState: PwaSnapshot = {
  installPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: detectIOS(),
  updateReady: false,
  waitingWorker: null,
  registration: null,
};

function emit() {
  for (const fn of listeners) fn();
}

function updatePwaState(patch: Partial<PwaSnapshot>) {
  pwaState = { ...pwaState, ...patch };
  emit();
}

function handleBeforeInstallPrompt(e: Event) {
  e.preventDefault();
  updatePwaState({ installPrompt: e as BeforeInstallPromptEvent });
}

function handleAppInstalled() {
  updatePwaState({ installPrompt: null, isInstalled: true });
}

let earlyListenersAttached = false;
if (typeof window !== "undefined" && import.meta.env.MODE !== "test") {
  earlyListenersAttached = true;
  window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  window.addEventListener("appinstalled", handleAppInstalled);
}

let initialized = false;

/**
 * Registers `/sw.js`, captures `beforeinstallprompt` for Android install,
 * tracks standalone mode, and watches for waiting Service Worker updates.
 */
export function initPwaRuntime(): () => void {
  if (typeof window === "undefined" || initialized) return () => {};
  if (import.meta.env.MODE === "test") return () => {};
  initialized = true;

  if (!earlyListenersAttached) {
    earlyListenersAttached = true;
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
  }

  const standaloneMedia = window.matchMedia?.("(display-mode: standalone)");
  const onStandaloneChange = (ev: MediaQueryListEvent) => {
    if (ev.matches) {
      updatePwaState({ installPrompt: null, isInstalled: true });
    } else {
      updatePwaState({ isInstalled: detectStandalone() });
    }
  };
  standaloneMedia?.addEventListener?.("change", onStandaloneChange);

  // Sync standalone status in case browser state changed before hydration
  if (detectStandalone() && !pwaState.isInstalled) {
    updatePwaState({ installPrompt: null, isInstalled: true });
  }

  if ("serviceWorker" in navigator) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        updatePwaState({ registration: reg });
        if (reg.waiting) {
          updatePwaState({ updateReady: true, waitingWorker: reg.waiting });
        }
        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              updatePwaState({ updateReady: true, waitingWorker: installing });
            }
          });
        });
      })
      .catch(() => {
        // Silent in unsupported/sandbox contexts
      });
  }

  return () => {
    standaloneMedia?.removeEventListener?.("change", onStandaloneChange);
  };
}

export function usePwaState(): PwaSnapshot {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => pwaState,
    () => pwaState,
  );
}

export async function triggerPwaInstall(): Promise<"accepted" | "dismissed" | "ios" | "manual"> {
  if (pwaState.installPrompt) {
    const promptEv = pwaState.installPrompt;
    await promptEv.prompt();
    const { outcome } = await promptEv.userChoice;
    updatePwaState({
      installPrompt: null,
      ...(outcome === "accepted" ? { isInstalled: true } : {}),
    });
    return outcome;
  }
  if (pwaState.isIOS) return "ios";
  return "manual";
}

/** @internal Used in unit tests to simulate Android / iOS / installed PWA states. */
export function __setPwaStateForTest(patch: Partial<PwaSnapshot>): void {
  updatePwaState(patch);
}

/** @internal Resets PWA snapshot in unit tests. */
export function __resetPwaStateForTest(): void {
  pwaState = {
    installPrompt: null,
    isInstalled: detectStandalone(),
    isIOS: detectIOS(),
    updateReady: false,
    waitingWorker: null,
    registration: null,
  };
  emit();
}

export function applyPwaUpdate(): void {
  if (pwaState.waitingWorker) {
    pwaState.waitingWorker.postMessage({ type: "SKIP_WAITING" });
  } else if (typeof window !== "undefined") {
    window.location.reload();
  }
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return online;
}

export function isPushSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!isPushSupported()) return "unsupported";
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function enablePushNotifications(accessToken?: string | null): Promise<{
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  persistedOnServer: boolean;
}> {
  if (!isPushSupported()) {
    return { permission: "unsupported", subscribed: false, persistedOnServer: false };
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { permission, subscribed: false, persistedOnServer: false };
  }

  let vapidKey = (import.meta.env["VITE_VAPID_PUBLIC_KEY"] as string | undefined)?.trim();
  if (!vapidKey && import.meta.env.VITE_STATIC_SPA !== "true") {
    try {
      const cfgRes = await fetch("/api/push/config");
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as { vapidPublicKey?: string | null };
        if (cfg.vapidPublicKey) vapidKey = cfg.vapidPublicKey;
      }
    } catch {
      // Non-fatal fallback
    }
  }

  let subscribed = false;
  let persistedOnServer = false;

  if (vapidKey && "serviceWorker" in navigator) {
    try {
      const reg = pwaState.registration ?? (await navigator.serviceWorker.ready);
      if (reg?.pushManager) {
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          const keyBytes = urlBase64ToUint8Array(vapidKey);
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyBytes.buffer as ArrayBuffer,
          });
        }
        if (sub) {
          subscribed = true;
          const jsonSub = sub.toJSON();
          try {
            window.localStorage.setItem("rovvela_push_sub", JSON.stringify(jsonSub));
          } catch {
            // ignore storage errors
          }
          if (
            import.meta.env.VITE_STATIC_SPA !== "true" &&
            jsonSub.endpoint &&
            jsonSub.keys?.["p256dh"] &&
            jsonSub.keys?.["auth"]
          ) {
            try {
              const headers: Record<string, string> = { "content-type": "application/json" };
              if (accessToken) headers["authorization"] = `Bearer ${accessToken}`;
              const saveRes = await fetch("/api/push/subscribe", {
                method: "POST",
                headers,
                body: JSON.stringify({ subscription: jsonSub }),
              });
              if (saveRes.ok) {
                const payload = (await saveRes.json()) as { persisted?: boolean };
                persistedOnServer = Boolean(payload.persisted);
              }
            } catch {
              // Non-fatal: subscription remains active locally
            }
          }
        }
      }
    } catch {
      // Fallback to local service worker / browser notifications
    }
  }
  return { permission, subscribed, persistedOnServer };
}

export async function disablePushNotifications(accessToken?: string | null): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    if ("serviceWorker" in navigator) {
      const reg = pwaState.registration ?? (await navigator.serviceWorker.getRegistration());
      const sub = await reg?.pushManager?.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        if (import.meta.env.VITE_STATIC_SPA !== "true" && endpoint) {
          const headers: Record<string, string> = { "content-type": "application/json" };
          if (accessToken) headers["authorization"] = `Bearer ${accessToken}`;
          await fetch("/api/push/unsubscribe", {
            method: "POST",
            headers,
            body: JSON.stringify({ endpoint }),
          }).catch(() => {});
        }
      }
    }
    window.localStorage.removeItem("rovvela_push_sub");
  } catch {
    // ignore cleanup errors
  }
}

export async function showBrowserNotification(
  title: string,
  body: string,
  url = "/account/notifications",
  tag?: string,
): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== "granted") return false;
  const safeUrl =
    typeof url === "string" && url.startsWith("/") && !url.startsWith("//")
      ? url
      : "/account/notifications";
  try {
    if ("serviceWorker" in navigator) {
      const reg = pwaState.registration ?? (await navigator.serviceWorker.getRegistration());
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, {
          body,
          icon: "/pwa-192x192.png",
          badge: "/pwa-192x192.png",
          ...(tag ? { tag } : {}),
          data: { url: safeUrl },
        });
        return true;
      }
    }
    const notif = new Notification(title, {
      body,
      icon: "/pwa-192x192.png",
      ...(tag ? { tag } : {}),
    });
    notif.onclick = () => {
      window.focus();
      window.location.assign(safeUrl);
    };
    return true;
  } catch {
    return false;
  }
}
