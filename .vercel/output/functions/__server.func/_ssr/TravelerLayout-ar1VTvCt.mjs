import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { C as currentUser, _ as cn, _n as useApp, f as canUseTestMode, tt as isTravelerOfRecord, vn as useAuthSession } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { n as Outlet } from "../_libs/@tanstack/react-router~AdminLayout-CUQMvZOr~HostLayout-qJLeXNZC~TravelerLayout-ar1VTv~duwho6pg+[...].mjs";
import { t as useRouterState } from "../_libs/tanstack__react-router7.mjs";
import { n as CalendarCheck, t as Heart } from "../_libs/lucide-react14.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as MessageSquare } from "../_libs/lucide-react52.mjs";
import { t as Mountain } from "../_libs/lucide-react54.mjs";
import { t as Search } from "../_libs/lucide-react62.mjs";
import { t as Settings } from "../_libs/lucide-react64.mjs";
import { t as UserRound } from "../_libs/lucide-react71.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { t as RoleMenu } from "./role-menu-jHlTXy3k.mjs";
import { t as AuthRoleGate } from "./AuthRoleGate-Bcp-nHxf.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelerLayout-ar1VTvCt.js
var import_jsx_runtime = require_jsx_runtime();
function isMatch(pathname, item) {
	const targets = [item.to, ...item.aliases ?? []];
	for (const t of targets) if (item.exact) {
		if (pathname === t || pathname === `${t}/`) return true;
	} else if (pathname === t || pathname.startsWith(`${t}/`)) return true;
	return false;
}
/**
* Modern Airbnb-style Personal Account Shell with compact left sidebar on desktop
* and 5-tab mobile bottom bar.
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
	const unreadInbox = me ? app.threads.filter((tr) => (tr.travelerId === me.id || me.uid && tr.travelerUid === me.uid) && tr.unread).length + app.notifications.filter((n) => (n.userId === me.id || me.uid && n.userUid === me.uid) && (!n.role || n.role === "traveler") && !n.read).length : 0;
	const isBookingRoute = (path) => path === "/account" || path === "/account/" || path.startsWith("/account/bookings") || path.startsWith("/account/trips") || path.startsWith("/account/history") || path.startsWith("/account/payments");
	const sidebarItems = [
		{
			to: "/account/profile",
			label: t("roleMenu.profile"),
			icon: UserRound,
			aliases: ["/profile"]
		},
		{
			to: "/account/bookings",
			label: t("roleMenu.myBookings"),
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
			label: t("roleMenu.favorites"),
			icon: Heart,
			badge: app.favorites.length,
			aliases: ["/favorites"]
		},
		{
			to: "/account/messages",
			label: t("roleMenu.messages"),
			icon: MessageSquare,
			badge: unreadInbox,
			aliases: ["/account/notifications"]
		},
		{
			to: "/account/security",
			label: t("bookingUi.settings"),
			icon: Settings,
			aliases: ["/account/support"]
		}
	];
	const canOpenHost = Boolean(session.canHost || session.isAdmin || me?.canHost || me?.role === "host" || me?.role === "admin");
	const mobileTabs = [
		{
			to: "/",
			label: t("traveler.nav.search"),
			icon: Search,
			exact: true
		},
		{
			to: "/account/favorites",
			label: t("traveler.nav.favorites"),
			icon: Heart,
			badge: app.favorites.length,
			aliases: ["/favorites"]
		},
		{
			to: "/account/bookings",
			label: t("traveler.nav.bookings"),
			icon: CalendarCheck,
			badge: activeCount,
			aliases: ["/account", "/account/trips"]
		},
		{
			to: "/account/messages",
			label: t("traveler.nav.chatsShort"),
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthRoleGate, {
		requiredRole: "traveler",
		productLabel: "ROVVELA",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex min-h-screen flex-col bg-[#F4F7FB] text-slate-950",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
					className: "pt-safe sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/",
								search: {},
								className: "inline-flex shrink-0 items-center gap-2 font-display text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap transition-opacity hover:opacity-80",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "grid size-8 place-items-center rounded-xl bg-[#1A6EF5]/10 text-[#1A6EF5]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mountain, { className: "size-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "ROVVELA" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/about",
								className: "hidden text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 sm:inline-block",
								children: t("bookingUi.about")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex shrink-0 items-center gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleMenu, { compact: true })
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 pt-6 pb-24 sm:px-6 lg:px-8 md:pb-14",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
						"aria-label": "Навігація акаунта",
						className: "hidden w-60 shrink-0 md:block",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sticky top-22 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
									className: "space-y-1",
									children: sidebarItems.map((item) => {
										const Icon = item.icon;
										const active = item.to === "/account/bookings" ? isBookingRoute(pathname) : isMatch(pathname, item);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: item.to,
											className: cn("flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm transition-colors", active ? "bg-[#EFF6FF] font-semibold text-[#1A6EF5]" : "font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex min-w-0 items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: cn("size-4 shrink-0", active ? "text-[#1A6EF5]" : "text-slate-500") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "truncate",
													children: item.label
												})]
											}), item.badge !== void 0 && item.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: cn("tabular-nums text-xs font-semibold", active ? "text-[#1A6EF5]" : "text-slate-400"),
												children: item.badge > 99 ? "99+" : item.badge
											})]
										}, item.to);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-3 border-t border-slate-100" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: canOpenHost ? "/host" : "/account/profile",
									className: "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4 shrink-0 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: t("bookingUi.forOwners")
									})]
								})
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
						className: "min-w-0 flex-1",
						children: children ?? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					"data-testid": "traveler-mobile-bottom-nav",
					"aria-label": "Швидка навігація",
					className: "pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden",
					children: mobileTabs.map((tab) => {
						const Icon = tab.icon;
						const active = tab.to === "/account/bookings" ? isBookingRoute(pathname) : isMatch(pathname, tab);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: tab.to,
							...tab.to === "/" ? { search: {} } : {},
							className: cn("flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors", active ? "font-semibold text-[#1A6EF5]" : "text-slate-500"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" }), tab.badge !== void 0 && tab.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#1A6EF5] px-1 text-[9px] font-bold text-white tabular-nums",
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
