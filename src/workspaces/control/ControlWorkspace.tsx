import { Link, Outlet } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarRange,
  ClipboardCheck,
  CreditCard,
  FileText,
  Flag,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Percent,
  RefreshCw,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { refreshFromSupabase, useApp } from "@/modules/shared/store";
import {
  WorkspaceShell,
  type WorkspaceMobileTab,
  type WorkspaceNavItem,
} from "../core/WorkspaceShell";

export function ControlWorkspace({ children }: { children?: ReactNode }) {
  const app = useApp();

  const moderationQueue = app.listings.filter((l) =>
    ["pending", "moderation", "needs_fixes"].includes(l.status),
  ).length;
  const openTickets = app.tickets.filter((t) => t.status !== "resolved").length;
  const flaggedReviews = app.reviews.filter((r) => r.status === "flagged").length;
  const complaintsCount = openTickets + flaggedReviews;
  const disputedBookings = app.bookings.filter(
    (b) => b.status === "needs_review" || Boolean(b.disputeOpenedAt && !b.disputeResolvedAt),
  ).length;
  const overdueCommissions = (app.commissionEntries ?? []).filter(
    (c) => c.status === "overdue" && !c.isTest,
  ).length;
  const pendingPayouts = app.payoutRequests.filter((p) => p.status === "requested").length;
  const unreadAdminNotices = app.notifications.filter((n) => n.role === "admin" && !n.read).length;

  const nav: WorkspaceNavItem[] = [
    {
      to: "/control",
      label: "Головна панель",
      icon: LayoutDashboard,
      group: "Огляд",
      exact: true,
    },
    {
      to: "/control/analytics",
      label: "Аналітика",
      icon: BarChart3,
      group: "Огляд",
    },
    {
      to: "/control/users",
      label: "Користувачі",
      icon: Users,
      group: "Користувачі",
    },
    {
      to: "/control/hosts",
      label: "Власники",
      icon: KeyRound,
      group: "Користувачі",
    },
    {
      to: "/control/travelers",
      label: "Мандрівники",
      icon: UserRound,
      group: "Користувачі",
    },
    {
      to: "/control/listings",
      label: "Об'єкти",
      icon: Building2,
      group: "Каталог і броні",
    },
    {
      to: "/control/moderation",
      label: "Модерація",
      icon: ClipboardCheck,
      group: "Каталог і броні",
      ...(moderationQueue > 0 ? { badge: moderationQueue } : {}),
    },
    {
      to: "/control/bookings",
      label: "Бронювання",
      icon: CalendarRange,
      group: "Каталог і броні",
      ...(disputedBookings > 0 ? { badge: disputedBookings } : {}),
    },
    {
      to: "/control/commissions",
      label: "Комісії",
      icon: Percent,
      group: "Фінанси",
      ...(overdueCommissions > 0 ? { badge: overdueCommissions } : {}),
    },
    {
      to: "/control/payments",
      aliases: ["/control/payouts"],
      label: "Платежі та виплати",
      icon: CreditCard,
      group: "Фінанси",
      ...(pendingPayouts > 0 ? { badge: pendingPayouts } : {}),
    },
    {
      to: "/control/complaints",
      aliases: ["/control/support", "/control/reviews"],
      label: "Скарги та звернення",
      icon: Flag,
      group: "Довіра і підтримка",
      ...(complaintsCount > 0 ? { badge: complaintsCount } : {}),
    },
    {
      to: "/control/notifications",
      label: "Сповіщення",
      icon: Bell,
      group: "Довіра і підтримка",
      ...(unreadAdminNotices > 0 ? { badge: unreadAdminNotices } : {}),
    },
    {
      to: "/control/categories",
      aliases: ["/control/regions"],
      label: "Категорії та регіони",
      icon: FolderKanban,
      group: "Платформа",
    },
    {
      to: "/control/legal",
      label: "Юридичні документи",
      icon: FileText,
      group: "Платформа",
    },
    {
      to: "/control/settings",
      label: "Налаштування платформи",
      icon: Settings,
      group: "Платформа",
    },
    {
      to: "/control/audit",
      label: "Журнал дій",
      icon: Activity,
      group: "Платформа",
    },
  ];

  const mobileTabs: WorkspaceMobileTab[] = [
    { to: "/control", label: "Огляд", icon: LayoutDashboard, exact: true },
    {
      to: "/control/moderation",
      label: "Модерація",
      icon: ClipboardCheck,
      ...(moderationQueue > 0 ? { badge: moderationQueue } : {}),
    },
    {
      to: "/control/bookings",
      label: "Броні",
      icon: CalendarRange,
      ...(disputedBookings > 0 ? { badge: disputedBookings } : {}),
    },
    {
      to: "/control/commissions",
      label: "Комісії",
      icon: Percent,
      ...(overdueCommissions > 0 ? { badge: overdueCommissions } : {}),
    },
    {
      to: "/control/complaints",
      label: "Скарги",
      icon: Flag,
      ...(complaintsCount > 0 ? { badge: complaintsCount } : {}),
    },
  ];

  return (
    <WorkspaceShell
      variant="control"
      requiredRole="admin"
      productName="ROVVELA CONTROL"
      nav={nav}
      mobileTabs={mobileTabs}
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refreshFromSupabase()
                .then(() => toast.success("Дані синхронізовано з Supabase"))
                .catch((err) =>
                  toast.error(err instanceof Error ? err.message : "Помилка синхронізації"),
                );
            }}
          >
            <RefreshCw className="size-3.5" /> Оновити
          </Button>
          {moderationQueue > 0 && (
            <Button
              size="sm"
              className="hidden bg-slate-900 text-white hover:bg-slate-800 sm:inline-flex"
              asChild
            >
              <Link to="/control/moderation">Черга модерації ({moderationQueue})</Link>
            </Button>
          )}
        </div>
      }
    >
      {children ?? <Outlet />}
    </WorkspaceShell>
  );
}
