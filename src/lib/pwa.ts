import { useEffect, useState, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaSnapshot {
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
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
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

let initialized = false;

/**
 * Registers `/sw.js`, captures `beforeinstallprompt` for Android/Desktop install,
 * tracks standalone mode, and watches for waiting Service Worker updates.
 */
export function initPwaRuntime(): () => void {
  if (typeof window === "undefined" || initialized) return () => {};
  if (import.meta.env.MODE === "test") return () => {};
  initialized = true;

  const onBeforeInstall = (e: Event) => {
    e.preventDefault();
    updatePwaState({ installPrompt: e as BeforeInstallPromptEvent });
  };

  const onAppInstalled = () => {
    updatePwaState({ installPrompt: null, isInstalled: true });
  };

  window.addEventListener("beforeinstallprompt", onBeforeInstall);
  window.addEventListener("appinstalled", onAppInstalled);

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
    window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    window.removeEventListener("appinstalled", onAppInstalled);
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

export async function enablePushNotifications(): Promise<{
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
}> {
  if (!isPushSupported()) return { permission: "unsupported", subscribed: false };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { permission, subscribed: false };
  }

  // Subscribe to PushManager if VAPID public key is configured in env
  const vapidKey = import.meta.env["VITE_VAPID_PUBLIC_KEY"] as string | undefined;
  let subscribed = false;
  if (vapidKey && "serviceWorker" in navigator) {
    try {
      const reg = pwaState.registration ?? (await navigator.serviceWorker.ready);
      if (reg?.pushManager) {
        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          subscribed = true;
        } else {
          const keyBytes = urlBase64ToUint8Array(vapidKey);
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: keyBytes.buffer as ArrayBuffer,
          });
          subscribed = Boolean(sub);
          try {
            window.localStorage.setItem("rovvela_push_sub", JSON.stringify(sub.toJSON()));
          } catch {
            // ignore storage errors
          }
        }
      }
    } catch {
      // Fallback to local service worker / browser notifications
    }
  }
  return { permission, subscribed };
}

export async function showBrowserNotification(
  title: string,
  body: string,
  url = "/account/notifications",
): Promise<boolean> {
  if (!isPushSupported() || Notification.permission !== "granted") return false;
  try {
    if ("serviceWorker" in navigator) {
      const reg = pwaState.registration ?? (await navigator.serviceWorker.getRegistration());
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, {
          body,
          icon: "/pwa-192x192.png",
          badge: "/pwa-192x192.png",
          data: { url },
        });
        return true;
      }
    }
    new Notification(title, { body, icon: "/pwa-192x192.png" });
    return true;
  } catch {
    return false;
  }
}
