import { Link, Outlet } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CalendarRange,
  FileText,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  Percent,
  Plus,
  Receipt,
  Settings,
  Star,
  Tag,
  Users,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  currentUser,
  isHostOfRecord,
  isOwnerOfListing,
  startNewDraft,
  useApp,
} from "@/modules/shared/store";
import {
  WorkspaceShell,
  type WorkspaceMobileTab,
  type WorkspaceNavItem,
} from "../core/WorkspaceShell";

export function HostWorkspace({ children }: { children?: ReactNode }) {
  const app = useApp();
  const me = currentUser(app);

  const myListings = me
    ? app.listings.filter((l) => isOwnerOfListing(l, me) && l.status !== "deleted")
    : [];
  const myBookings = me ? app.bookings.filter((b) => isHostOfRecord(b, me)) : [];

  const pendingRequests = myBookings.filter((b) =>
    ["pending", "awaiting_payment"].includes(b.status),
  ).length;

  const unreadMessages = me
    ? app.threads.filter(
        (t) => (t.hostId === me.id || (me.uid && t.hostUid === me.uid)) && t.unread,
      ).length
    : 0;

  const unreadNotifications = me
    ? app.notifications.filter(
        (n) =>
          n.role === "host" && (n.userId === me.id || (me.uid && n.userUid === me.uid)) && !n.read,
      ).length +
      app.notices.filter((n) => (n.hostId === me.id || (me.uid && n.hostUid === me.uid)) && !n.read)
        .length
    : 0;

  const unpaidCommissions = me
    ? (app.commissionEntries ?? []).filter(
        (c) =>
          (c.hostId === me.id || (me.uid && c.hostUid === me.uid)) &&
          ["unpaid", "partial", "overdue", "accrued", "partially_paid"].includes(c.status),
      ).length
    : 0;

  const nav: WorkspaceNavItem[] = [
    {
      to: "/host",
      label: "Бізнес-панель",
      icon: LayoutDashboard,
      group: "Огляд",
      exact: true,
    },
    {
      to: "/host/analytics",
      label: "Аналітика",
      icon: BarChart3,
      group: "Огляд",
    },
    {
      to: "/host/listings",
      label: "Мої об'єкти",
      icon: Building2,
      group: "Об'єкти та тарифи",
      ...(myListings.length > 0 ? { badge: myListings.length } : {}),
    },
    {
      to: "/host/add",
      label: "Створити оголошення",
      icon: Plus,
      group: "Об'єкти та тарифи",
    },
    {
      to: "/host/calendar",
      label: "Календар",
      icon: CalendarDays,
      group: "Об'єкти та тарифи",
    },
    {
      to: "/host/pricing",
      label: "Ціни та доступність",
      icon: Tag,
      group: "Об'єкти та тарифи",
    },
    {
      to: "/host/bookings",
      label: "Бронювання",
      icon: CalendarRange,
      group: "Бронювання та гості",
    },
    {
      to: "/host/requests",
      label: "Запити",
      icon: Inbox,
      group: "Бронювання та гості",
      ...(pendingRequests > 0 ? { badge: pendingRequests } : {}),
    },
    {
      to: "/host/guests",
      label: "Гості",
      icon: Users,
      group: "Бронювання та гості",
    },
    {
      to: "/host/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      group: "Бронювання та гості",
      ...(unreadMessages > 0 ? { badge: unreadMessages } : {}),
    },
    {
      to: "/host/reviews",
      label: "Відгуки",
      icon: Star,
      group: "Бронювання та гості",
    },
    {
      to: "/host/income",
      label: "Доходи",
      icon: Wallet,
      group: "Фінанси та комісії",
    },
    {
      to: "/host/commissions",
      label: "Комісії ROVVELA",
      icon: Percent,
      group: "Фінанси та комісії",
      ...(unpaidCommissions > 0 ? { badge: unpaidCommissions } : {}),
    },
    {
      to: "/host/commission-payments",
      label: "Платежі комісій",
      icon: Receipt,
      group: "Фінанси та комісії",
    },
    {
      to: "/host/documents",
      label: "Документи",
      icon: FileText,
      group: "Управління",
    },
    {
      to: "/host/notifications",
      label: "Сповіщення",
      icon: Bell,
      group: "Управління",
      ...(unreadNotifications > 0 ? { badge: unreadNotifications } : {}),
    },
    {
      to: "/host/settings",
      label: "Налаштування",
      icon: Settings,
      group: "Управління",
    },
    {
      to: "/host/support",
      label: "Підтримка",
      icon: LifeBuoy,
      group: "Управління",
    },
  ];

  const mobileTabs: WorkspaceMobileTab[] = [
    { to: "/host", label: "Огляд", icon: LayoutDashboard, exact: true },
    { to: "/host/listings", label: "Об'єкти", icon: Building2 },
    { to: "/host/calendar", label: "Календар", icon: CalendarDays },
    {
      to: "/host/bookings",
      label: "Броні",
      icon: CalendarRange,
      ...(pendingRequests > 0 ? { badge: pendingRequests } : {}),
    },
    {
      to: "/host/messages",
      label: "Чат",
      icon: MessageSquare,
      ...(unreadMessages > 0 ? { badge: unreadMessages } : {}),
    },
  ];

  return (
    <WorkspaceShell
      variant="host"
      requiredRole="host"
      productName="Host Studio"
      nav={nav}
      mobileTabs={mobileTabs}
      headerActions={
        <Button
          size="sm"
          className="bg-[#0F4C45] text-white hover:bg-[#0B3B35] whitespace-nowrap"
          asChild
        >
          <Link to="/host/add" onClick={() => startNewDraft()}>
            <Plus className="size-4" /> Додати об&apos;єкт
          </Link>
        </Button>
      }
    >
      {children ?? <Outlet />}
    </WorkspaceShell>
  );
}
