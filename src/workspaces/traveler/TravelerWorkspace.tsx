import { Link, Outlet } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  Compass,
  CreditCard,
  Heart,
  History,
  Home,
  LifeBuoy,
  Luggage,
  MessageSquare,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { currentUser, isTravelerOfRecord, useApp } from "@/modules/shared/store";
import {
  WorkspaceShell,
  type WorkspaceMobileTab,
  type WorkspaceNavItem,
} from "../core/WorkspaceShell";

export function TravelerWorkspace({ children }: { children?: ReactNode }) {
  const app = useApp();
  const me = currentUser(app);

  const myBookings = me ? app.bookings.filter((b) => isTravelerOfRecord(b, me)) : [];
  const activeBookings = myBookings.filter((b) =>
    [
      "pending",
      "awaiting_payment",
      "confirmed",
      "checked_in",
      "awaiting_stay_confirmation",
    ].includes(b.status),
  ).length;

  const unreadMessages = me
    ? app.threads.filter(
        (t) => (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)) && t.unread,
      ).length
    : 0;

  const unreadNotifications = me
    ? app.notifications.filter(
        (n) =>
          n.role === "traveler" &&
          (n.userId === me.id || (me.uid && n.userUid === me.uid)) &&
          !n.read,
      ).length
    : 0;

  const openTickets = me
    ? app.tickets.filter(
        (t) =>
          t.from === "traveler" &&
          (t.userId === me.id || (me.uid && t.userUid === me.uid)) &&
          t.status !== "resolved",
      ).length
    : 0;

  const nav: WorkspaceNavItem[] = [
    {
      to: "/account",
      label: "Головна",
      icon: Home,
      group: "Подорожі",
      exact: true,
    },
    {
      to: "/account/trips",
      aliases: ["/trips"],
      label: "Мої поїздки",
      icon: Luggage,
      group: "Подорожі",
    },
    {
      to: "/account/bookings",
      label: "Бронювання",
      icon: CalendarCheck,
      group: "Подорожі",
      ...(activeBookings > 0 ? { badge: activeBookings } : {}),
    },
    {
      to: "/account/favorites",
      aliases: ["/favorites"],
      label: "Обране",
      icon: Heart,
      group: "Подорожі",
      ...(app.favorites.length > 0 ? { badge: app.favorites.length } : {}),
    },
    {
      to: "/account/messages",
      label: "Повідомлення",
      icon: MessageSquare,
      group: "Спілкування",
      ...(unreadMessages > 0 ? { badge: unreadMessages } : {}),
    },
    {
      to: "/account/notifications",
      label: "Сповіщення",
      icon: Bell,
      group: "Спілкування",
      ...(unreadNotifications > 0 ? { badge: unreadNotifications } : {}),
    },
    {
      to: "/account/payments",
      label: "Платежі",
      icon: CreditCard,
      group: "Фінанси та архів",
    },
    {
      to: "/account/history",
      label: "Історія",
      icon: History,
      group: "Фінанси та архів",
    },
    {
      to: "/account/profile",
      aliases: ["/profile", "/account/security"],
      label: "Профіль",
      icon: UserRound,
      group: "Акаунт",
    },
    {
      to: "/account/support",
      label: "Підтримка",
      icon: LifeBuoy,
      group: "Акаунт",
      ...(openTickets > 0 ? { badge: openTickets } : {}),
    },
  ];

  const mobileTabs: WorkspaceMobileTab[] = [
    { to: "/account", label: "Головна", icon: Home, exact: true },
    {
      to: "/account/bookings",
      label: "Броні",
      icon: CalendarCheck,
      ...(activeBookings > 0 ? { badge: activeBookings } : {}),
    },
    { to: "/account/favorites", label: "Обране", icon: Heart },
    {
      to: "/account/messages",
      label: "Чат",
      icon: MessageSquare,
      ...(unreadMessages > 0 ? { badge: unreadMessages } : {}),
    },
    { to: "/account/profile", label: "Профіль", icon: UserRound },
  ];

  return (
    <WorkspaceShell
      variant="traveler"
      requiredRole="traveler"
      productName="Кабінет мандрівника"
      nav={nav}
      mobileTabs={mobileTabs}
      headerActions={
        <Button
          size="sm"
          className="bg-[#0F4C45] text-white hover:bg-[#0B3B35] whitespace-nowrap"
          asChild
        >
          <Link to="/" search={{}}>
            <Compass className="size-4" /> Знайти житло
          </Link>
        </Button>
      }
    >
      {children ?? <Outlet />}
    </WorkspaceShell>
  );
}
