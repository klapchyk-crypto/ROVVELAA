import { useNavigate } from "@tanstack/react-router";
import { Bell, BellOff, BellRing, CheckCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  disablePushNotifications,
  enablePushNotifications,
  getNotificationPermission,
  isPushSupported,
} from "@/lib/pwa";
import { getAccessToken } from "@/lib/supabase";
import { fmtDate } from "@/modules/shared/format";
import {
  currentUser,
  markAppNotificationsRead,
  markSingleNotificationRead,
  useApp,
} from "@/modules/shared/store";
import type { Role } from "@/modules/shared/types";
import { CabinetHeader, EmptyState, FilterTabs, Panel } from "./primitives";

function normalizeNotificationLink(rawLink: string): {
  pathname: string;
  search: Record<string, string>;
} {
  const trimmed = rawLink.trim();
  const safePath = trimmed.startsWith("/") && !trimmed.startsWith("//") ? trimmed : "/";
  try {
    const parsed = new URL(safePath, "https://rovvela.local");
    let pathname = parsed.pathname;
    if (pathname === "/control/finance" || pathname === "/admin/finance") {
      pathname = "/control/commissions";
    } else if (pathname === "/host/finance" || pathname === "/host/finances") {
      pathname = "/host/commissions";
    } else if (pathname === "/bookings") {
      pathname = "/account/bookings";
    }
    const search: Record<string, string> = {};
    parsed.searchParams.forEach((value, key) => {
      if (value) search[key] = value;
    });
    return { pathname, search };
  } catch {
    return { pathname: "/", search: {} };
  }
}

export function NotificationsView({ role }: { role: Role }) {
  const app = useApp();
  const me = currentUser(app);
  const navigate = useNavigate();
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [pushSupported, setPushSupported] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | "unsupported">(
    "unsupported",
  );
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    setPushSupported(isPushSupported());
    setPushPermission(getNotificationPermission());
  }, []);

  const items = useMemo(() => {
    const list = app.notifications.filter((n) => {
      if (role === "admin") return n.role === "admin" || !n.userId;
      if (n.isTest) return false;
      if (!me) return false;
      const matchesUser = n.userId === me.id || (me.uid && n.userUid === me.uid);
      return Boolean(matchesUser && (!n.role || n.role === role));
    });
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [app.notifications, me, role]);

  const unreadCount = items.filter((n) => !n.read).length;
  const visible = tab === "unread" ? items.filter((n) => !n.read) : items;

  const handleOpenNotification = (id: string, read: boolean, link?: string) => {
    if (!read) markSingleNotificationRead(id);
    if (!link) return;
    const { pathname, search } = normalizeNotificationLink(link);
    void navigate({
      to: pathname as "/",
      search: search as never,
    });
  };

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      const token = await getAccessToken();
      const res = await enablePushNotifications(token);
      setPushPermission(getNotificationPermission());
      if (res.permission === "granted" && res.persistedOnServer) {
        toast.success("Push-сповіщення увімкнено та прив'язано до вашого акаунта");
      } else if (res.permission === "granted" && res.subscribed) {
        toast.success("Сповіщення браузера увімкнено");
      } else if (res.permission === "granted") {
        toast.info("Сповіщення браузера увімкнено (серверний Web Push очікує VAPID-ключі)");
      } else if (res.permission === "denied") {
        toast.error("Доступ до сповіщень заблоковано в налаштуваннях браузера");
      } else {
        toast.error("Не вдалося увімкнути Push-сповіщення на цьому пристрої");
      }
    } catch {
      toast.error("Помилка активації Push-сповіщень");
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    try {
      const token = await getAccessToken();
      await disablePushNotifications(token);
      toast.success("Push-підписку на цьому пристрої вимкнено");
    } catch {
      toast.error("Не вдалося вимкнути Push-підписку");
    } finally {
      setPushBusy(false);
    }
  };

  const subtitleText =
    role === "traveler"
      ? "Оперативні оновлення щодо ваших бронювань та повідомлень від власників."
      : "Оперативні оновлення щодо заявок на бронювання, завершення проживання та комісій ROVVELA.";

  const emptyDescription =
    role === "traveler"
      ? "Тут з'являться сповіщення про статуси ваших бронювань та повідомлення від власників."
      : "Тут з'являться сповіщення про нові заявки на бронювання, завершення проживання та комісії ROVVELA.";

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Сповіщення"
        subtitle={subtitleText}
        actions={
          unreadCount > 0 && me ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                markAppNotificationsRead(me.id);
                toast.success("Усі сповіщення позначено прочитаними");
              }}
            >
              <CheckCheck className="size-4" /> Прочитати всі ({unreadCount})
            </Button>
          ) : null
        }
      />

      {pushSupported && (
        <div
          data-testid="push-notifications-bar"
          className="flex flex-col gap-3 rounded-2xl border border-neutral-200/80 bg-white/85 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              {pushPermission === "denied" ? (
                <BellOff className="size-4 text-red-700" />
              ) : (
                <BellRing className="size-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-base font-semibold text-neutral-950 sm:text-sm">
                {pushPermission === "granted"
                  ? "Push-сповіщення браузера активні"
                  : pushPermission === "denied"
                    ? "Push-сповіщення заблоковані в браузері"
                    : "Увімкніть Push-сповіщення"}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-neutral-600 sm:text-xs">
                {pushPermission === "granted"
                  ? role === "traveler"
                    ? "Ви отримуватимете оновлення щодо ваших бронювань та повідомлень від власників."
                    : "Ви отримуватимете нагадування про нові заявки та підтвердження проживання."
                  : pushPermission === "denied"
                    ? "Дозвольте сповіщення для ROVVELA у налаштуваннях браузера, щоб отримувати нагадування."
                    : role === "traveler"
                      ? "Отримуйте миттєві оновлення про підтвердження бронювань та повідомлення."
                      : "Отримуйте миттєві сповіщення про нові заявки та завершення проживання."}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pushPermission !== "granted" && pushPermission !== "denied" && (
              <Button
                type="button"
                size="sm"
                disabled={pushBusy}
                onClick={() => void handleEnablePush()}
                className="min-h-[40px] rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]"
              >
                <BellRing className="size-4" /> Увімкнути Push
              </Button>
            )}
            {pushPermission === "granted" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pushBusy}
                onClick={() => void handleDisablePush()}
                className="min-h-[40px] rounded-xl bg-white"
              >
                <BellOff className="size-4" /> Вимкнути
              </Button>
            )}
          </div>
        </div>
      )}

      <FilterTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "all", label: "Усі", count: items.length },
          { value: "unread", label: "Непрочитані", count: unreadCount },
        ]}
      />

      <Panel noPadding>
        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={tab === "unread" ? "Немає непрочитаних сповіщень" : "Сповіщень поки немає"}
            description={emptyDescription}
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {visible.map((n) => (
              <div
                key={n.id}
                data-testid={`notification-item-${n.id}`}
                className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                  n.read ? "bg-white" : "bg-[#0F4C45]/[0.03]"
                }`}
              >
                <div
                  role={n.link ? "button" : undefined}
                  tabIndex={n.link ? 0 : undefined}
                  onClick={() => {
                    if (n.link) handleOpenNotification(n.id, n.read, n.link);
                  }}
                  onKeyDown={(e) => {
                    if (n.link && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      handleOpenNotification(n.id, n.read, n.link);
                    }
                  }}
                  className={`min-w-0 flex-1 ${n.link ? "cursor-pointer" : ""}`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[13.5px] text-neutral-500 sm:text-xs">
                    <span className={n.read ? "text-neutral-500" : "font-semibold text-[#0F4C45]"}>
                      {n.read ? "Прочитано" : "Нове"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{fmtDate(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-base font-semibold text-neutral-950 sm:text-sm">{n.title}</p>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-neutral-600 sm:text-sm">{n.body}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.link && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-[40px] rounded-xl"
                      onClick={() => handleOpenNotification(n.id, n.read, n.link)}
                    >
                      Відкрити
                    </Button>
                  )}
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="min-h-[40px] rounded-xl"
                      onClick={() => markSingleNotificationRead(n.id)}
                    >
                      Прочитано
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
