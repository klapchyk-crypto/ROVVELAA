import { Link } from "@tanstack/react-router";
import { Bell, Check, CheckCheck, ExternalLink } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/modules/shared/format";
import {
  currentUser,
  markAppNotificationsRead,
  markNoticesRead,
  markSingleNotificationRead,
  useApp,
} from "@/modules/shared/store";
import type { Role } from "@/modules/shared/types";
import { EmptyView, PageTitle, SegmentedFilter, Surface, WorkspacePage } from "./ui";

export function NotificationCenter({
  role,
  title = "Сповіщення",
  subtitle = "Усі події щодо бронювань, повідомлень, комісій та системних оновлень.",
}: {
  role: Role;
  title?: string;
  subtitle?: string;
}) {
  const app = useApp();
  const me = currentUser(app);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const appItems = app.notifications
    .filter((n) => {
      if (role === "admin") return n.role === "admin";
      return n.role === role && (n.userId === me?.id || (me?.uid && n.userUid === me.uid));
    })
    .map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      at: n.createdAt,
      read: n.read,
      link: n.link,
      source: "app" as const,
    }));

  const hostNoticeItems =
    role === "host" && me
      ? app.notices
          .filter((n) => n.hostId === me.id || (me.uid && n.hostUid === me.uid))
          .map((n) => ({
            id: n.id,
            title: "Подія по об'єкту",
            body: n.text,
            at: n.at,
            read: n.read,
            link: n.bookingId ? "/host/bookings" : undefined,
            source: "notice" as const,
          }))
      : [];

  const merged = [...appItems, ...hostNoticeItems].sort((a, b) => b.at.localeCompare(a.at));
  const unreadCount = merged.filter((x) => !x.read).length;
  const visible = filter === "unread" ? merged.filter((x) => !x.read) : merged;

  const handleReadAll = () => {
    if (!me) return;
    markAppNotificationsRead(me.id);
    if (role === "host") markNoticesRead(me.id);
    toast.success("Усі сповіщення позначено як прочитані");
  };

  return (
    <WorkspacePage>
      <PageTitle
        title={title}
        subtitle={subtitle}
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={handleReadAll}>
              <CheckCheck className="size-4" /> Позначити всі прочитаними
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedFilter
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Усі", count: merged.length },
            { value: "unread", label: "Непрочитані", count: unreadCount },
          ]}
        />
      </div>

      <Surface noPadding>
        {visible.length === 0 ? (
          <EmptyView
            icon={Bell}
            title={filter === "unread" ? "Немає непрочитаних сповіщень" : "Сповіщень поки немає"}
            description="Нові події щодо бронювань, повідомлень та статусів з'являтимуться тут у реальному часі."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((item) => (
              <div
                key={`${item.source}-${item.id}`}
                className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                  item.read ? "bg-white" : "bg-[#0F4C45]/[0.03]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span
                      className={
                        item.read ? "font-medium text-slate-700" : "font-semibold text-slate-950"
                      }
                    >
                      {item.title}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{fmtDateTime(item.at)}</span>
                    {!item.read && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0F4C45]">Нове</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{item.body}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.link && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={item.link}>
                        Відкрити <ExternalLink className="size-3.5" />
                      </Link>
                    </Button>
                  )}
                  {!item.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markSingleNotificationRead(item.id)}
                    >
                      <Check className="size-4" /> Прочитано
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Surface>
    </WorkspacePage>
  );
}
