import { i as __toESM } from "../_runtime.mjs";
import { j as fmtDateTime } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { Vt as setRole, Z as markAppNotificationsRead, g as cn, on as useApp, sn as useAuthSession, t as Button, x as currentUser } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~dy6t1tjp+[...].mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { n as CalendarCheck, t as Heart } from "../_libs/lucide-react14.mjs";
import { t as House } from "../_libs/lucide-react37.mjs";
import { t as KeyRound } from "../_libs/lucide-react39.mjs";
import { t as Map } from "../_libs/lucide-react46.mjs";
import { a as Logo } from "./primitives-CvpDsuj-.mjs";
import { t as RoleMenu } from "./role-menu-DSGZEhj-.mjs";
import { t as LanguageSwitcher } from "./language-switcher-DTwWRAS0.mjs";
import { n as PWAInstallButton } from "./pwa-controls-RiRw9QEI.mjs";
import { i as PopoverTrigger$1, n as PopoverContent$1, r as PopoverPortal, t as Popover$1 } from "../_libs/radix-ui__react-popover.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelShell-CC3bfBJu.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Popover = Popover$1;
var PopoverTrigger = PopoverTrigger$1;
var PopoverContent = import_react.forwardRef(({ className, align = "center", sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverPortal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverContent$1, {
	ref,
	align,
	sideOffset,
	className: cn("z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-popover-content-transform-origin)", className),
	...props
}) }));
PopoverContent.displayName = PopoverContent$1.displayName;
function emailBadge(status) {
	if (status === "sent") return "Надіслано на email";
	return "У кабінеті";
}
function TravelNavLinks() {
	const app = useApp();
	const { t } = useI18n();
	const session = useAuthSession();
	const me = currentUser(app);
	const isSignedIn = Boolean(session.uid && session.emailVerified);
	const isHost = Boolean(session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host");
	const linkClass = "flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-foreground sm:px-3";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/",
			search: {},
			activeOptions: { exact: true },
			className: linkClass,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map, { className: "size-4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden md:inline",
					children: t("nav.map")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only md:hidden",
					children: t("nav.map")
				})
			]
		}),
		isSignedIn && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/account/favorites",
			className: linkClass,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "size-4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden md:inline",
					children: t("traveler.nav.favorites")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only md:hidden",
					children: t("traveler.nav.favorites")
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/account/bookings",
			className: linkClass,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "size-4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden md:inline",
					children: t("traveler.nav.bookings")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sr-only md:hidden",
					children: t("traveler.nav.bookings")
				})
			]
		})] }),
		isSignedIn && (isHost || session.isAdmin) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/host",
			onClick: () => {
				if (!session.isAdmin) setRole("host");
			},
			className: linkClass,
			"data-testid": "travel-nav-host-link",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden xl:inline",
					children: t("nav.hostCabinet")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden md:inline xl:hidden",
					children: t("roleMenu.roleHost")
				})
			]
		}) : isSignedIn ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/host",
			className: linkClass,
			"data-testid": "travel-nav-become-host-link",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hidden md:inline",
				children: t("roleMenu.becomeHost")
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/login",
			search: {
				mode: "register",
				role: "host"
			},
			className: linkClass,
			"data-testid": "travel-nav-become-host-link",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hidden md:inline",
				children: t("roleMenu.becomeHost")
			})]
		})
	] });
}
function TravelShell({ children, wide = false }) {
	const app = useApp();
	const session = useAuthSession();
	const me = currentUser(app);
	const myNotifications = me && session.uid && session.emailVerified ? app.notifications.filter((n) => n.userUid === (me.uid ?? me.id) || n.userId === me.id) : [];
	const hasUnread = myNotifications.some((n) => !n.read);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rovvela-canvas min-h-screen",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "glass-nav sticky top-0 z-30 border-b",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex h-15 max-w-7xl items-center gap-1.5 px-2.5 sm:gap-2 sm:px-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "TRAVEL" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/about",
							className: "ml-2 flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-white/60 hover:text-neutral-950 data-[status=active]:bg-white/80 data-[status=active]:text-neutral-950 sm:ml-4",
							children: "Про нас"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
							className: "ml-auto flex items-center gap-0.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelNavLinks, {})
						}),
						me && session.uid && session.emailVerified && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Popover, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PopoverTrigger, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "ghost",
								size: "icon",
								className: "relative size-9 shrink-0 rounded-full",
								"aria-label": "Сповіщення",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }), hasUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute right-2 top-2 size-1.5 rounded-full bg-ember" })]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PopoverContent, {
							align: "end",
							className: "w-[min(92vw,23rem)]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mb-2 flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold",
									children: "Сповіщення"
								}), hasUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "link",
									size: "sm",
									onClick: () => markAppNotificationsRead(me.id),
									children: "Прочитати всі"
								})]
							}), myNotifications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "py-3 text-sm text-muted-foreground",
								children: "Поки що сповіщень немає"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-80 divide-y overflow-y-auto",
								children: myNotifications.slice(0, 10).map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2.5 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: !n.read ? "font-medium" : "text-muted-foreground",
											children: n.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-xs text-muted-foreground",
											children: n.body
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fmtDateTime(n.createdAt) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "rounded bg-muted px-1.5 py-0.5",
												children: emailBadge(n.emailStatus)
											})]
										})
									]
								}, n.id))
							})]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {
							compact: true,
							className: "hidden lg:inline-flex"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSwitcher, { compact: true }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleMenu, { compact: true })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: `mx-auto w-full animate-fade px-3 py-6 sm:px-6 ${wide ? "max-w-7xl" : "max-w-6xl"}`,
				children
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t px-3 pb-8 pt-5 text-xs text-muted-foreground sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"© ",
					(/* @__PURE__ */ new Date()).getFullYear(),
					" ROVVELA · Україна"
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
					"aria-label": "Юридичні документи",
					className: "flex flex-wrap items-center gap-x-4 gap-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "terms" },
							className: "hover:text-foreground",
							children: "Угода користувача"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "public-offer" },
							className: "hover:text-foreground",
							children: "Публічна оферта"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "privacy" },
							className: "hover:text-foreground",
							children: "Конфіденційність"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "cookies" },
							className: "hover:text-foreground",
							children: "Cookies"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "booking-rules" },
							className: "hover:text-foreground",
							children: "Правила бронювання"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "cancellation-refund" },
							className: "hover:text-foreground",
							children: "Скасування і повернення"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal",
							className: "font-medium text-foreground hover:underline",
							children: "Усі документи"
						})
					]
				})]
			})
		]
	});
}
//#endregion
export { TravelShell as a, TravelNavLinks as i, PopoverContent as n, PopoverTrigger as r, Popover as t };
