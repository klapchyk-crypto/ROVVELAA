import { useNavigate } from "@tanstack/react-router";
import { Bell, CheckCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/modules/shared/format";
import {
  currentUser,
  markAppNotificationsRead,
  markSingleNotificationRead,
  useApp,
} from "@/modules/shared/store";
import type { Role } from "@/modules/shared/types";
import { CabinetHeader, EmptyState, FilterTabs, Panel } from "./primitives";

export function NotificationsView({ role }: { role: Role }) {
  const app = useApp();
  const me = currentUser(app);
  const navigate = useNavigate();
  const [tab, setTab] = useState<"all" | "unread">("all");

  const items = useMemo(() => {
    const list = app.notifications.filter((n) => {
      if (role === "admin") return n.role === "admin" || !n.userId;
      if (!me) return false;
      const matchesUser = n.userId === me.id || (me.uid && n.userUid === me.uid);
      return Boolean(matchesUser && (!n.role || n.role === role));
    });
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [app.notifications, me, role]);

  const unreadCount = items.filter((n) => !n.read).length;
  const visible = tab === "unread" ? items.filter((n) => !n.read) : items;

  return (
    <div className="space-y-6">
      <CabinetHeader
        title="Сповіщення"
        subtitle="Оперативні оновлення бронювань, підтверджень проживання та комісій ROVVELA."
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
            description="Тут з'являться сповіщення про нові бронювання, підтвердження оплати та системні події."
          />
        ) : (
          <div className="divide-y divide-neutral-100">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                  n.read ? "bg-white" : "bg-[#0F4C45]/[0.03]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                    <span className={n.read ? "text-neutral-500" : "font-semibold text-[#0F4C45]"}>
                      {n.read ? "Прочитано" : "Нове"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{fmtDate(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-neutral-950">{n.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-neutral-600">{n.body}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.link && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!n.read) markSingleNotificationRead(n.id);
                        const raw = n.link!.trim();
                        const normalized =
                          raw === "/control/finance" || raw === "/admin/finance"
                            ? "/control/commissions"
                            : raw === "/host/finance" || raw === "/host/finances"
                              ? "/host/income"
                              : raw === "/bookings"
                                ? "/account/bookings"
                                : raw.startsWith("/")
                                  ? raw
                                  : "/";
                        void navigate({ to: normalized as "/" });
                      }}
                    >
                      Відкрити
                    </Button>
                  )}
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="ghost"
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
