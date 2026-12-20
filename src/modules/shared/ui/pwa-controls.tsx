import {
  Bell,
  BellOff,
  CheckCircle2,
  Download,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import {
  applyPwaUpdate,
  enablePushNotifications,
  getNotificationPermission,
  isPushSupported,
  showBrowserNotification,
  triggerPwaInstall,
  useOnlineStatus,
  usePwaState,
} from "@/lib/pwa";
import { cn } from "@/lib/utils";

export function PWAInstallButton({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const pwa = usePwaState();
  const [guideMode, setGuideMode] = useState<"ios" | "manual" | null>(null);

  if (pwa.isInstalled) return null;

  const handleClick = async () => {
    const res = await triggerPwaInstall();
    if (res === "accepted") {
      toast.success(t("pwa.installed"));
    } else if (res === "ios") {
      setGuideMode("ios");
    } else if (res === "manual") {
      setGuideMode("manual");
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => void handleClick()}
        aria-label={t("pwa.install")}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700/20 bg-emerald-50/90 font-semibold text-[#0F4C45] transition-colors hover:bg-emerald-100/90",
          compact ? "h-10 px-2.5 text-xs" : "h-10 px-3.5 text-xs",
          className,
        )}
      >
        <Download className="size-3.5 shrink-0" />
        <span className={compact ? "hidden sm:inline" : ""}>
          {compact ? t("pwa.installShort") : t("pwa.install")}
        </span>
      </button>

      {guideMode && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="pwa-install-guide-modal"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-xs"
          onClick={() => setGuideMode(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/80 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="grid size-10 place-items-center rounded-2xl bg-[#0F4C45] text-white">
                  <Smartphone className="size-5" />
                </div>
                <h2 className="font-display text-base font-bold text-neutral-950">
                  {guideMode === "ios" ? t("pwa.iosTitle") : t("pwa.install")}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                aria-label={t("common.close")}
                className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100"
              >
                <X className="size-4" />
              </button>
            </div>

            {guideMode === "ios" ? (
              <ol className="mt-4 space-y-3 text-sm text-neutral-700">
                <li className="flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3">
                  <Share className="mt-0.5 size-4 shrink-0 text-[#0F4C45]" />
                  <span>{t("pwa.iosStep1")}</span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3">
                  <Download className="mt-0.5 size-4 shrink-0 text-[#0F4C45]" />
                  <span>{t("pwa.iosStep2")}</span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-neutral-50 p-3">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#0F4C45]" />
                  <span>{t("pwa.iosStep3")}</span>
                </li>
              </ol>
            ) : (
              <p className="mt-4 rounded-xl bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-700">
                {t("pwa.manualHint")}
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                onClick={() => setGuideMode(null)}
                className="h-10 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]"
              >
                {t("common.close")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PWAUpdateBanner() {
  const { t } = useI18n();
  const pwa = usePwaState();
  const [dismissed, setDismissed] = useState(false);

  if (!pwa.updateReady || dismissed) return null;

  return (
    <div
      role="status"
      data-testid="pwa-update-banner"
      className="fixed right-4 bottom-20 left-4 z-[90] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-emerald-700/30 bg-[#0C2320] px-4 py-3 text-white shadow-2xl md:bottom-6"
    >
      <div className="flex min-w-0 items-center gap-2.5 text-sm">
        <RefreshCw className="size-4 shrink-0 text-emerald-300" />
        <span className="truncate font-medium">{t("pwa.updateAvailable")}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={applyPwaUpdate}
          className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-emerald-300"
        >
          {t("pwa.updateNow")}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t("common.close")}
          className="grid size-7 place-items-center rounded-lg text-white/70 hover:bg-white/10"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const { t } = useI18n();
  const online = useOnlineStatus();

  if (online) return null;

  return (
    <div
      role="status"
      data-testid="pwa-offline-banner"
      className="fixed top-2 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="size-3.5 text-amber-400" />
      <span>{t("pwa.offlineBanner")}</span>
    </div>
  );
}

export function PushNotificationsCard() {
  const { t } = useI18n();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    getNotificationPermission(),
  );
  const [busy, setBusy] = useState(false);

  const supported = isPushSupported();

  const handleEnable = async () => {
    setBusy(true);
    try {
      const res = await enablePushNotifications();
      setPermission(res.permission);
      if (res.permission === "granted") {
        toast.success(t("pwa.pushEnabled"));
        await showBrowserNotification("ROVVELAA", t("pwa.pushEnabled"));
      } else if (res.permission === "denied") {
        toast.error(t("pwa.pushDenied"));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    const ok = await showBrowserNotification(
      "ROVVELAA",
      "Сповіщення працюють коректно / Notifications active",
    );
    if (ok) {
      toast.success(t("pwa.pushTest"));
    }
  };

  return (
    <section
      data-testid="pwa-push-card"
      className="space-y-3 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-xs"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#0F4C45]">
            {permission === "denied" ? <BellOff className="size-5" /> : <Bell className="size-5" />}
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-neutral-950">
              {t("pwa.pushTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-600">{t("pwa.pushDesc")}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {!supported ? (
            <span className="text-xs text-neutral-500">{t("pwa.pushUnsupported")}</span>
          ) : permission === "granted" ? (
            <>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="size-3.5" /> {t("pwa.pushEnabled")}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleTest()}
                className="h-9 rounded-xl bg-white"
              >
                {t("pwa.pushTest")}
              </Button>
            </>
          ) : permission === "denied" ? (
            <span className="text-xs font-medium text-amber-700">{t("pwa.pushDenied")}</span>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              data-testid="enable-push-btn"
              onClick={() => void handleEnable()}
              className="h-9 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]"
            >
              <Bell className="size-3.5" /> {t("pwa.pushEnable")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
