import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Bell, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { isListingDeleted } from "../shared/rules";
import { useApp } from "../shared/store";
import { DashboardShell, type NavItem } from "../shared/ui/dashboard-shell";
import { inputClass } from "../shared/ui/primitives";
import { controlMobileBottomNav, controlNav } from "./navigation";

const SECTION_TITLES: Record<string, string> = {
  "/control": "Огляд платформи",
  "/control/analytics": "Аналітика",
  "/control/users": "Користувачі",
  "/control/hosts": "Власники",
  "/control/travelers": "Мандрівники",
  "/control/listings": "Об'єкти розміщення",
  "/control/moderation": "Модерація об'єктів",
  "/control/bookings": "Бронювання",
  "/control/payments": "Платежі та транзакції",
  "/control/commissions": "Комісії платформи",
  "/control/payouts": "Виплати власникам",
  "/control/support": "Скарги та звернення",
  "/control/reviews": "Відгуки",
  "/control/notifications": "Сповіщення",
  "/control/categories": "Категорії",
  "/control/regions": "Регіони",
  "/control/legal": "Юридичні документи",
  "/control/settings": "Налаштування платформи",
  "/control/audit": "Журнал дій",
};

export function ControlLayout() {
  const app = useApp();
  const { pathname } = useLocation();
  const [q, setQ] = useState("");

  const activeListings = app.listings.filter((l) => !isListingDeleted(l));
  const matches = activeListings
    .filter(
      (l) =>
        q.trim() &&
        `${l.title} ${l.city}`.toLowerCase().includes(q.trim().toLowerCase()),
    )
    .slice(0, 6);

  const pendingModeration = activeListings.filter(
    (l) => l.status === "moderation" || l.status === "pending",
  ).length;
  const openTickets = app.tickets.filter((t) => t.status !== "resolved").length;
  const flaggedReviews = app.reviews.filter((r) => r.status === "flagged").length;
  const overdueCommissions = (app.commissionEntries ?? []).filter(
    (c) => c.status === "overdue",
  ).length;
  const pendingPayouts = (app.payoutRequests ?? []).filter(
    (p) => p.status === "requested" || p.status === "approved" || p.status === "processing",
  ).length;
  const disputedBookings = app.bookings.filter((b) => b.status === "needs_review").length;

  const applyBadge = (item: NavItem): NavItem => {
    if (item.to === "/control/moderation") return { ...item, badge: pendingModeration };
    if (item.to === "/control/support") return { ...item, badge: openTickets };
    if (item.to === "/control/reviews") return { ...item, badge: flaggedReviews };
    if (item.to === "/control/commissions") return { ...item, badge: overdueCommissions };
    if (item.to === "/control/payouts") return { ...item, badge: pendingPayouts };
    if (item.to === "/control/bookings") return { ...item, badge: disputedBookings };
    return item;
  };

  const navWithBadges = controlNav.map(applyBadge);
  const bottomNavWithBadges = controlMobileBottomNav.map(applyBadge);
  const bottomToSet = new Set(controlMobileBottomNav.map((n) => String(n.to)));
  const moreNav = navWithBadges.filter((n) => !bottomToSet.has(String(n.to)));

  const totalAlerts =
    pendingModeration + openTickets + flaggedReviews + disputedBookings + overdueCommissions;

  const normalizedPath =
    pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const sectionTitle = SECTION_TITLES[normalizedPath] ?? "ROVVELA CONTROL";

  return (
    <DashboardShell
      product="CONTROL"
      home="/control"
      role="admin"
      nav={navWithBadges}
      mobileBottomNav={bottomNavWithBadges}
      moreNav={moreNav}
      moreTitle="ROVVELA CONTROL"
      topbar={
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground lg:hidden">
              {sectionTitle}
            </p>
            <p className="hidden truncate text-xs text-muted-foreground lg:block">
              ROVVELA CONTROL · {sectionTitle}
            </p>
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9" aria-label="Пошук у платформі">
                <Search className="size-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <input
                aria-label="Глобальний пошук об’єктів"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className={inputClass}
                placeholder="Назва об’єкта або місто..."
              />
              <div className="mt-2 max-h-64 divide-y overflow-y-auto">
                {matches.map((l) => (
                  <Link
                    key={l.id}
                    to="/listing/$id"
                    params={{ id: l.id }}
                    className="block py-2 text-sm hover:text-primary"
                  >
                    <span className="font-medium">{l.title}</span>
                    <span className="block text-xs text-muted-foreground">{l.city}</span>
                  </Link>
                ))}
                {q.trim() && matches.length === 0 && (
                  <p className="py-3 text-center text-xs text-muted-foreground">
                    Об&apos;єктів не знайдено
                  </p>
                )}
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative size-9"
                aria-label="Сповіщення адміністратора"
              >
                <Bell className="size-4" />
                {totalAlerts > 0 && (
                  <span className="tabular absolute right-1 top-1 grid min-w-4 place-items-center rounded bg-ember px-1 text-[10px] font-semibold leading-4 text-ember-foreground">
                    {totalAlerts > 99 ? "99+" : totalAlerts}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 divide-y p-2 text-sm">
              <Link
                to="/control/moderation"
                className="flex items-center justify-between rounded px-2 py-2 hover:bg-muted/60"
              >
                <span>На модерації</span>
                <span className="tabular font-semibold">{pendingModeration}</span>
              </Link>
              <Link
                to="/control/bookings"
                className="flex items-center justify-between rounded px-2 py-2 hover:bg-muted/60"
              >
                <span>Спірні бронювання</span>
                <span className="tabular font-semibold">{disputedBookings}</span>
              </Link>
              <Link
                to="/control/commissions"
                className="flex items-center justify-between rounded px-2 py-2 hover:bg-muted/60"
              >
                <span>Прострочені комісії</span>
                <span className="tabular font-semibold">{overdueCommissions}</span>
              </Link>
              <Link
                to="/control/reviews"
                className="flex items-center justify-between rounded px-2 py-2 hover:bg-muted/60"
              >
                <span>Скарги на відгуки</span>
                <span className="tabular font-semibold">{flaggedReviews}</span>
              </Link>
              <Link
                to="/control/support"
                className="flex items-center justify-between rounded px-2 py-2 hover:bg-muted/60"
              >
                <span>Відкриті звернення</span>
                <span className="tabular font-semibold">{openTickets}</span>
              </Link>
            </PopoverContent>
          </Popover>
        </>
      }
    >
      <Outlet />
    </DashboardShell>
  );
}
