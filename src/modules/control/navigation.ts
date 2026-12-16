import {
  Banknote,
  Bell,
  Building2,
  CalendarCheck,
  Compass,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Percent,
  Settings,
  ShieldCheck,
  Star,
  Tags,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import type { NavItem } from "../shared/ui/dashboard-shell";

export const controlNav: NavItem[] = [
  { to: "/control", label: "Огляд платформи", icon: LayoutDashboard, group: "Огляд" },
  { to: "/control/analytics", label: "Аналітика", icon: TrendingUp },

  { to: "/control/users", label: "Користувачі", icon: Users, group: "Учасники" },
  { to: "/control/hosts", label: "Власники", icon: KeyRound },
  { to: "/control/travelers", label: "Мандрівники", icon: Compass },

  { to: "/control/listings", label: "Об'єкти розміщення", icon: Building2, group: "Каталог та угоди" },
  { to: "/control/moderation", label: "Модерація об'єктів", icon: ShieldCheck },
  { to: "/control/bookings", label: "Бронювання", icon: CalendarCheck },

  { to: "/control/payments", label: "Платежі та транзакції", icon: Wallet, group: "Фінанси" },
  { to: "/control/commissions", label: "Комісії платформи", icon: Percent },
  { to: "/control/payouts", label: "Виплати власникам", icon: Banknote },

  { to: "/control/support", label: "Скарги та звернення", icon: LifeBuoy, group: "Якість і довіра" },
  { to: "/control/reviews", label: "Відгуки", icon: Star },
  { to: "/control/notifications", label: "Сповіщення", icon: Bell },

  { to: "/control/categories", label: "Категорії", icon: Tags, group: "Конфігурація" },
  { to: "/control/regions", label: "Регіони", icon: MapPin },
  { to: "/control/legal", label: "Юридичні документи", icon: FileText },
  { to: "/control/settings", label: "Налаштування платформи", icon: Settings },
  { to: "/control/audit", label: "Журнал дій", icon: History },
];

export const controlMobileBottomNav: NavItem[] = [
  { to: "/control", label: "Огляд", icon: LayoutDashboard },
  { to: "/control/moderation", label: "Модерація", icon: ShieldCheck },
  { to: "/control/bookings", label: "Броні", icon: CalendarCheck },
  { to: "/control/support", label: "Звернення", icon: LifeBuoy },
];
