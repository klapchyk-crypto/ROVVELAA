import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { Gt as startNewDraft, H as isHostOfRecord, Vt as setRole, X as logoutAccount, g as cn, on as useApp, sn as useAuthSession, t as Button, x as currentUser } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~dy6t1tjp+[...].mjs";
import { n as Outlet } from "../_libs/@tanstack/react-router~AdminLayout-CY7d-MgT~HostLayout-B8dDpgPC~TravelerLayout-C-XUHp~pcil9h00+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as useRouterState } from "../_libs/tanstack__react-router8.mjs";
import { t as Building2 } from "../_libs/lucide-react11.mjs";
import { n as CalendarCheck } from "../_libs/lucide-react14.mjs";
import { t as Calendar } from "../_libs/lucide-react15.mjs";
import { t as Menu } from "../_libs/lucide-react24.mjs";
import { t as ExternalLink } from "../_libs/lucide-react31.mjs";
import { n as LayoutDashboard, t as Shield } from "../_libs/lucide-react40.mjs";
import { t as LogOut } from "../_libs/lucide-react43.mjs";
import { t as Plus } from "../_libs/lucide-react48.mjs";
import { t as UserRound } from "../_libs/lucide-react61.mjs";
import { t as Wallet } from "../_libs/lucide-react63.mjs";
import { t as X } from "../_libs/lucide-react65.mjs";
import { t as RoleMenu } from "./role-menu-DSGZEhj-.mjs";
import { u as UserAvatar } from "./primitives-Wi5UnNOl.mjs";
import { t as AuthRoleGate } from "./AuthRoleGate--NpjSG-n.mjs";
import { t as LanguageSwitcher } from "./language-switcher-DTwWRAS0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/HostLayout-B8dDpgPC.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function isRouteActive(pathname, item) {
	if (item.exact) return pathname === item.to || pathname === `${item.to}/`;
	if (pathname === item.to || pathname.startsWith(`${item.to}/`)) return true;
	if (item.aliases?.some((a) => pathname === a || pathname.startsWith(`${a}/`))) return true;
	return false;
}
/**
* Clean 5-Screen HutsHub-inspired Host Cabinet Shell.
* Exactly 5 nav sections: Огляд · Об'єкти · Календар · Бронювання · Фінанси.
*/
function HostLayout({ children }) {
	const app = useApp();
	const { t } = useI18n();
	const session = useAuthSession();
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const [drawerOpen, setDrawerOpen] = (0, import_react.useState)(false);
	const me = currentUser(app);
	const badges = (0, import_react.useMemo)(() => {
		const uid = me?.uid ?? me?.id ?? session.uid ?? "";
		return {
			pendingRequests: app.bookings.filter((b) => !b.isTest && isHostOfRecord(b, me)).filter((b) => b.status === "pending").length,
			unreadInbox: app.threads.filter((t) => (t.hostId === me?.id || uid && t.hostUid === uid) && t.unread).length + app.notifications.filter((n) => !n.read && n.role === "host" && (n.userId === me?.id || uid && n.userUid === uid)).length,
			unpaidComm: (app.commissionEntries ?? []).filter((c) => !c.isTest && (c.hostId === me?.id || uid && c.hostUid === uid) && c.status !== "paid" && c.status !== "waived" && c.commissionAmount - c.paidAmount > 0).length
		};
	}, [
		app.bookings,
		app.threads,
		app.notifications,
		app.commissionEntries,
		me,
		session
	]);
	const navItems = [
		{
			to: "/host",
			label: t("host.nav.overview"),
			shortLabel: t("host.nav.overview"),
			icon: LayoutDashboard,
			exact: true,
			aliases: ["/host/analytics"]
		},
		{
			to: "/host/listings",
			label: t("host.nav.listings"),
			shortLabel: t("host.nav.listings"),
			icon: Building2,
			aliases: ["/host/add"]
		},
		{
			to: "/host/calendar",
			label: t("host.nav.calendar"),
			shortLabel: t("host.nav.calendar"),
			icon: Calendar,
			aliases: ["/host/pricing"]
		},
		{
			to: "/host/bookings",
			label: t("host.nav.bookings"),
			shortLabel: t("host.nav.bookingsShort"),
			icon: CalendarCheck,
			aliases: [
				"/host/requests",
				"/host/guests",
				"/host/messages",
				"/host/notifications",
				"/host/reviews"
			],
			badge: badges.pendingRequests + badges.unreadInbox || void 0
		},
		{
			to: "/host/commissions",
			label: t("host.nav.settlements"),
			shortLabel: t("host.nav.settlementsShort"),
			icon: Wallet,
			aliases: [
				"/host/income",
				"/host/commission-payments",
				"/host/settings",
				"/host/documents",
				"/host/support"
			],
			badge: badges.unpaidComm || void 0
		}
	];
	const activeItem = navItems.find((i) => isRouteActive(pathname, i)) ?? navItems[0];
	const handleAddProperty = () => {
		startNewDraft();
		setDrawerOpen(false);
		navigate({ to: "/host/add" });
	};
	const sidebarContent = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-full flex-col bg-[#0C2320] text-white",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex h-16 items-center justify-between border-b border-white/10 px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/host",
					onClick: () => setDrawerOpen(false),
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-display text-lg font-bold tracking-tight text-white",
						children: "ROVVELA"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold tracking-wider text-emerald-300 uppercase",
						children: "HOST"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setDrawerOpen(false),
					className: "grid size-10 place-items-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white lg:hidden",
					"aria-label": t("common.closeMenu"),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-4 pt-4 pb-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					onClick: handleAddProperty,
					className: "h-11 w-full justify-center rounded-xl bg-emerald-400 font-semibold text-neutral-950 hover:bg-emerald-300",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }),
						" ",
						t("host.addListing")
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "flex-1 space-y-1 px-3 py-3",
				"aria-label": "Навігація власника",
				children: navItems.map((item) => {
					const active = isRouteActive(pathname, item);
					const Icon = item.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: item.to,
						onClick: () => setDrawerOpen(false),
						className: cn("flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors", active ? "bg-white/14 text-white" : "text-white/75 hover:bg-white/8 hover:text-white"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex min-w-0 items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: item.label
							})]
						}), item.badge !== void 0 && item.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums text-xs font-semibold text-emerald-300",
							children: item.badge
						})]
					}, item.to);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 border-t border-white/10 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 px-1 pb-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserAvatar, {
						name: me?.name ?? session.displayName ?? "Власник",
						avatarUrl: me?.avatarUrl,
						size: "sm"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-xs font-semibold text-white",
							children: me?.name ?? session.displayName ?? "Власник"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-xs text-white/65",
							children: me?.email ?? session.email
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-1 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							search: {},
							onClick: () => setDrawerOpen(false),
							className: "flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3.5" }),
								" ",
								t("nav.toMap")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/account/profile",
							onClick: () => setDrawerOpen(false),
							className: "flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-3.5" }),
								" ",
								t("roleMenu.profile")
							]
						}),
						session.isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/control",
							onClick: () => {
								setRole("admin");
								setDrawerOpen(false);
							},
							className: "flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "size-3.5" }),
								" ",
								t("nav.adminPanel")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								logoutAccount().then(() => navigate({
									to: "/",
									search: {}
								}));
							},
							className: "flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-left text-white/70 hover:bg-white/10 hover:text-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-3.5" }),
								" ",
								t("nav.logout")
							]
						})
					]
				})]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthRoleGate, {
		requiredRole: "host",
		productLabel: "ROVVELA HOST",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rovvela-canvas flex min-h-screen text-neutral-950",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "sticky top-0 hidden h-screen w-64 shrink-0 lg:block xl:w-72",
					children: sidebarContent
				}),
				drawerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "fixed inset-0 z-50 flex lg:hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "fixed inset-0 bg-neutral-950/45 backdrop-blur-xs",
						onClick: () => setDrawerOpen(false)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "relative z-10 h-full w-72 max-w-[85vw]",
						children: sidebarContent
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 flex-1 flex-col",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "glass-nav sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b px-4 sm:px-6 lg:px-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-0 items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setDrawerOpen(true),
								className: "glass-soft grid size-10 place-items-center rounded-xl text-neutral-800 hover:bg-white/85 lg:hidden",
								"aria-label": t("common.openMenu"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, { className: "size-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate font-display text-base font-semibold text-neutral-950",
								children: activeItem?.label ?? t("host.nav.overview")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex shrink-0 items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									size: "sm",
									onClick: handleAddProperty,
									className: "hidden h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35] sm:inline-flex",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }),
										" ",
										t("host.addListing")
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSwitcher, { compact: true }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleMenu, { compact: true })
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
						className: "mx-auto w-full max-w-7xl flex-1 px-4 py-7 pb-24 sm:px-6 lg:px-8 lg:pb-12",
						children: children ?? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
					"data-testid": "host-mobile-bottom-nav",
					"aria-label": "Швидка навігація власника",
					className: "glass-nav pb-safe fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t lg:hidden",
					children: navItems.map((tab) => {
						const active = isRouteActive(pathname, tab);
						const Icon = tab.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: tab.to,
							className: cn("flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors", active ? "font-semibold text-[#0F4C45]" : "text-neutral-500"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" }), tab.badge !== void 0 && tab.badge > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute -top-1.5 -right-2.5 grid min-w-4 place-items-center rounded-full bg-[#0F4C45] px-1 text-[9px] font-bold text-white tabular-nums",
									children: tab.badge > 9 ? "9+" : tab.badge
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: tab.shortLabel
							})]
						}, tab.to);
					})
				})
			]
		})
	});
}
//#endregion
export { HostLayout };
