import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { K as isTravelerOfRecord, d as canUseTestMode, g as cn, on as useApp, sn as useAuthSession, x as currentUser } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~l3sk7m0e+[...].mjs";
import { n as Outlet } from "../_libs/@tanstack/react-router~AdminLayout-CY7d-MgT~HostLayout-B8dDpgPC~TravelerLayout-C-XUHp~nspzfri2+[...].mjs";
import { t as useRouterState } from "../_libs/tanstack__react-router8.mjs";
import { n as CalendarCheck, t as Heart } from "../_libs/lucide-react14.mjs";
import { t as MessageSquare } from "../_libs/lucide-react47.mjs";
import { t as Search } from "../_libs/lucide-react54.mjs";
import { t as UserRound } from "../_libs/lucide-react61.mjs";
import { t as RoleMenu } from "./role-menu-DSGZEhj-.mjs";
import { t as AuthRoleGate } from "./AuthRoleGate--NpjSG-n.mjs";
import { t as LanguageSwitcher } from "./language-switcher-DTwWRAS0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelerLayout-C-XUHpY7.js
var import_jsx_runtime = require_jsx_runtime();
function isMatch(pathname, item) {
	const targets = [item.to, ...item.aliases ?? []];
	for (const t of targets) if (item.exact) {
		if (pathname === t || pathname === `${t}/`) return true;
	} else if (pathname === t || pathname.startsWith(`${t}/`)) return true;
	return false;
}
/**
* Clean 4-Screen Airbnb-style Personal Account Shell.
* 4 clean desktop links: Бронювання · Обране · Повідомлення · Профіль.
* 5-tab mobile bottom bar: Пошук · Обране · Бронювання · Чати · Профіль.
*/
function TravelerLayout({ children }) {
	const app = useApp();
	const { t } = useI18n();
	const session = useAuthSession();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const me = currentUser(app);
	const includeTest = canUseTestMode(app, session);
	const activeCount = me ? app.bookings.filter((b) => (includeTest || !b.isTest) && isTravelerOfRecord(b, me) && [
		"pending",
		"awaiting_payment",
		"confirmed",
		"checked_in",
		"awaiting_stay_confirmation"
	].includes(b.status)).length : 0;
	const unreadInbox = me ? app.threads.filter((t) => (t.travelerId === me.id || me.uid && t.travelerUid === me.uid) && t.unread).length + app.notifications.filter((n) => (n.userId === me.id || me.uid && n.userUid === me.uid) && (!n.role || n.role === "traveler") && !n.read).length : 0;
	const navItems = [
		{
			to: "/account/bookings",
			label: t("traveler.nav.bookings"),
			icon: CalendarCheck,
			badge: activeCount,
			aliases: [
				"/account",
				"/account/trips",
				"/account/history",
				"/account/payments",
				"/trips"
			]
		},
		{
			to: "/account/favorites",
			label: t("traveler.nav.favorites"),
			icon: Heart,
			badge: app.favorites.length,
			aliases: ["/favorites"]
		},
		{
			to: "/account/messages",
			label: t("traveler.nav.messages"),
			icon: MessageSquare,
			badge: unreadInbox,
			aliases: ["/account/notifications"]
		},
		{
			to: "/account/profile",
			label: t("traveler.nav.profile"),
			icon: UserRound,
			aliases: [
				"/profile",
				"/account/security",
				"/account/support"
			]
		}
	];
	const mobileTabs = [
		{
			to: "/",
			label: t("traveler.nav.search"),
			icon: Search,
			exact: true
		},
		navItems[1],
		navItems[0],
		{
			...navItems[2],
			label: t("traveler.nav.chatsShort")
		},
		navItems[3]
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthRoleGate, {
		requiredRole: "traveler",
		productLabel: "ROVVELA",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rovvela-canvas flex min-h-screen flex-col text-neutral-950",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
					className: "glass-nav sticky top-0 z-30 border-b",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 2xl:max-w-7xl",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								search: {},
								className: "font-display text-lg font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 transition-opacity hover:opacity-80",
								children: "ROVVELA"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
								"aria-label": "Особиста навігація",
								className: "hidden items-center gap-7 md:flex",
								children: navItems.map((item) => {
									const active = item.to === "/account/bookings" ? pathname === "/account" || pathname === "/account/" || pathname.startsWith("/account/bookings") || pathname.startsWith("/account/trips") || pathname.startsWith("/account/history") || pathname.startsWith("/account/payments") : isMatch(pathname, item);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: item.to,
										className: cn("relative inline-flex h-16 items-center gap-1.5 text-sm whitespace-nowrap shrink-0 transition-colors", active ? "font-semibold text-neutral-950 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#0F4C45]" : "font-medium text-neutral-600 hover:text-neutral-950"),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label }), item.badge !== void 0 && item.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums text-xs font-semibold text-[#0F4C45]",
											children: item.badge > 99 ? "99+" : item.badge
										})]
									}, item.to);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSwitcher, { compact: true }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleMenu, { compact: true })]
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					className: "mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-24 sm:px-6 lg:px-8 md:pb-14 2xl:max-w-7xl",
					children: children ?? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					"data-testid": "traveler-mobile-bottom-nav",
					"aria-label": "Швидка навігація",
					className: "glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t md:hidden",
					children: mobileTabs.map((tab) => {
						const Icon = tab.icon;
						const active = tab.to === "/account/bookings" ? pathname === "/account" || pathname === "/account/" || pathname.startsWith("/account/bookings") || pathname.startsWith("/account/trips") || pathname.startsWith("/account/history") || pathname.startsWith("/account/payments") : isMatch(pathname, tab);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: tab.to,
							...tab.to === "/" ? { search: {} } : {},
							className: cn("flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors", active ? "font-semibold text-[#0F4C45]" : "text-neutral-500"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" }), tab.badge !== void 0 && tab.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[9px] font-bold text-white tabular-nums",
									children: tab.badge > 9 ? "9+" : tab.badge
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: tab.label
							})]
						}, tab.to);
					})
				})
			]
		})
	});
}
//#endregion
export { TravelerLayout };
