import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { C as currentUser, Jt as setRole, _ as cn, _n as useApp, f as canUseTestMode, it as logoutAccount, rt as loginWithGoogle, tt as isTravelerOfRecord, vn as useAuthSession } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as useRouterState } from "../_libs/tanstack__react-router7.mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { n as CalendarCheck, t as Heart } from "../_libs/lucide-react14.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as ChevronRight } from "../_libs/lucide-react21.mjs";
import { n as LogIn, r as Circle, t as Menu } from "../_libs/lucide-react25.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as KeyRound } from "../_libs/lucide-react41.mjs";
import { t as LogOut } from "../_libs/lucide-react47.mjs";
import { t as MailCheck } from "../_libs/lucide-react48.mjs";
import { t as MessageSquare } from "../_libs/lucide-react52.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react67.mjs";
import { t as UserRound } from "../_libs/lucide-react71.mjs";
import { t as Avatar } from "./primitives-Cs6QUE0z.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { a as DropdownMenuItemIndicator, c as DropdownMenuRadioItem$1, d as DropdownMenuSubTrigger$1, f as DropdownMenuTrigger$1, i as DropdownMenuItem$1, l as DropdownMenuSeparator$1, n as DropdownMenuCheckboxItem$1, o as DropdownMenuLabel$1, r as DropdownMenuContent$1, s as DropdownMenuPortal, t as DropdownMenu$1, u as DropdownMenuSubContent$1 } from "../_libs/@radix-ui/react-dropdown-menu~AboutPage-B6J5b4iM~AdminLayout-CUQMvZOr~HostLayout-qJLe~o0900n1x+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/role-menu-jHlTXy3k.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var DropdownMenu = DropdownMenu$1;
var DropdownMenuTrigger = DropdownMenuTrigger$1;
var DropdownMenuSubTrigger = import_react.forwardRef(({ className, inset, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuSubTrigger$1, {
	ref,
	className: cn("flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm focus:outline-hidden focus:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0", inset && "pl-8", className),
	...props,
	children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "ml-auto" })]
}));
DropdownMenuSubTrigger.displayName = DropdownMenuSubTrigger$1.displayName;
var DropdownMenuSubContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSubContent$1, {
	ref,
	className: cn("z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)", className),
	...props
}));
DropdownMenuSubContent.displayName = DropdownMenuSubContent$1.displayName;
var DropdownMenuContent = import_react.forwardRef(({ className, sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuPortal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent$1, {
	ref,
	sideOffset,
	className: cn("z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md", "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)", className),
	...props
}) }));
DropdownMenuContent.displayName = DropdownMenuContent$1.displayName;
var DropdownMenuItem = import_react.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem$1, {
	ref,
	className: cn("relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm focus:outline-hidden transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0", inset && "pl-8", className),
	...props
}));
DropdownMenuItem.displayName = DropdownMenuItem$1.displayName;
var DropdownMenuCheckboxItem = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuCheckboxItem$1, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm focus:outline-hidden transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItemIndicator, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }) })
	}), children]
}));
DropdownMenuCheckboxItem.displayName = DropdownMenuCheckboxItem$1.displayName;
var DropdownMenuRadioItem = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuRadioItem$1, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm focus:outline-hidden transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItemIndicator, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "h-2 w-2 fill-current" }) })
	}), children]
}));
DropdownMenuRadioItem.displayName = DropdownMenuRadioItem$1.displayName;
var DropdownMenuLabel = import_react.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel$1, {
	ref,
	className: cn("px-2 py-1.5 text-sm font-semibold", inset && "pl-8", className),
	...props
}));
DropdownMenuLabel.displayName = DropdownMenuLabel$1.displayName;
var DropdownMenuSeparator = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator$1, {
	ref,
	className: cn("-mx-1 my-1 h-px bg-muted", className),
	...props
}));
DropdownMenuSeparator.displayName = DropdownMenuSeparator$1.displayName;
var DropdownMenuShortcut = ({ className, ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("ml-auto text-xs tracking-widest opacity-60", className),
		...props
	});
};
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";
/**
* Unified Airbnb-style Profile Menu.
* Single account model:
* - Regular user: Мої бронювання · Мій профіль · Повідомлення · Обране · Стати власником / Здавати житло · Вийти
* - Host: Мої бронювання · Мій профіль · Повідомлення · Обране · Кабінет власника · Вийти
* - Admin: same + Адмін-панель
* Uses real <Link> elements via DropdownMenuItem asChild so desktop & mobile touch navigation always resolves cleanly.
*/
function RoleMenu({ compact = false, className }) {
	const app = useApp();
	const { t } = useI18n();
	const session = useAuthSession();
	const navigate = useNavigate();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const isInsideHostCabinet = pathname === "/host" || pathname.startsWith("/host/");
	const user = currentUser(app);
	const [open, setOpen] = (0, import_react.useState)(false);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const isHost = Boolean(session.canHost || session.accountRole === "host" || user?.canHost || user?.role === "host");
	const includeTest = canUseTestMode(app, session);
	const activeBookingsCount = user ? app.bookings.filter((b) => (includeTest || !b.isTest) && isTravelerOfRecord(b, user) && [
		"pending",
		"awaiting_payment",
		"confirmed",
		"checked_in",
		"awaiting_stay_confirmation"
	].includes(b.status)).length : 0;
	const unreadMessagesCount = user ? app.threads.filter((t) => (t.travelerId === user.id || user.uid && t.travelerUid === user.uid) && t.unread).length : 0;
	const unreadNotifsCount = user ? app.notifications.filter((n) => (n.userId === user.id || user.uid && n.userUid === user.uid) && (!n.role || n.role === "traveler") && !n.read).length : 0;
	const hasUnreadBadge = unreadMessagesCount + unreadNotifsCount > 0;
	const handleGoogleSignIn = async () => {
		setOpen(false);
		setBusy(true);
		try {
			await loginWithGoogle();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося увійти через Google");
			setBusy(false);
		}
	};
	const handleSignOut = () => {
		setOpen(false);
		logoutAccount().then(() => {
			toast.success("Ви вийшли з облікового запису");
			navigate({
				to: "/",
				search: {}
			});
		});
	};
	const roleSubtitle = !session.uid ? t("auth.loginPrompt") : !session.emailVerified ? `${session.email ?? ""}` : session.isAdmin ? `${session.email ?? ""} · ${t("roleMenu.roleAdmin")}` : isHost ? `${session.email ?? ""} · ${t("roleMenu.roleHost")}` : session.email ?? "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuTrigger, {
			"data-testid": "profile-menu-trigger",
			"aria-label": t("roleMenu.account"),
			className: cn("glass-soft relative flex min-h-[40px] min-w-[44px] items-center gap-2 rounded-full pl-2.5 pr-1.5 text-sm font-medium text-neutral-900 outline-hidden transition-all hover:bg-white/85 focus-visible:ring-2 focus-visible:ring-[#0F4C45]/40", className),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
					className: "size-4 text-neutral-700",
					"aria-hidden": "true"
				}),
				!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden max-w-28 truncate text-xs font-semibold sm:block",
					children: user ? user.name.split(/\s+/)[0] : t("nav.login")
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "relative",
					children: [user ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
						name: user.name,
						className: "size-7"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "grid size-7 place-items-center rounded-full bg-[#0F4C45]/12 text-[#0F4C45]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-4" })
					}), hasUnreadBadge && session.uid && session.emailVerified && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						"aria-hidden": "true",
						className: "absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[#0F4C45] ring-2 ring-white"
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			align: "end",
			sideOffset: 8,
			className: "glass-sheet z-[70] w-72 rounded-2xl border-white/80 p-1.5 shadow-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuLabel, {
					className: "px-2.5 py-2 font-normal",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "truncate text-sm font-semibold text-neutral-950",
						children: user ? user.name : t("roleMenu.guestTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "truncate text-xs text-neutral-600",
						children: roleSubtitle
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
				!session.uid ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/login",
							onClick: () => setOpen(false),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-4 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex-1 font-medium",
								children: [t("roleMenu.loginOrRegister"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[11px] font-normal text-neutral-600",
									children: t("roleMenu.loginSubtitle")
								})]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						disabled: busy,
						onSelect: () => void handleGoogleSignIn(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "size-4 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex-1",
							children: [t("roleMenu.continueGoogle"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-[11px] text-neutral-600",
								children: t("roleMenu.continueGoogleSub")
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/login",
							search: {
								mode: "register",
								role: "host"
							},
							onClick: () => setOpen(false),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex-1",
								children: [t("roleMenu.becomeHostFull"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[11px] text-neutral-600",
									children: t("roleMenu.becomeHostSub")
								})]
							})]
						})
					})
				] }) : !session.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/login",
							onClick: () => setOpen(false),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailCheck, { className: "size-4 text-ember" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex-1",
								children: [t("roleMenu.verifyEmail"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[11px] text-neutral-600",
									children: t("roleMenu.verifyEmailSub")
								})]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5 text-destructive focus:text-destructive",
						onSelect: handleSignOut,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), t("nav.logout")]
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/account/bookings",
							onClick: () => setOpen(false),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "size-4 text-[#0F4C45]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex-1 font-medium",
									children: t("roleMenu.myBookings")
								}),
								activeBookingsCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "tabular-nums text-xs font-semibold text-[#0F4C45]",
									children: activeBookingsCount
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/account/profile",
							onClick: () => setOpen(false),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-4 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1 font-medium",
								children: t("roleMenu.profile")
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/account/messages",
							onClick: () => setOpen(false),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "size-4 text-[#0F4C45]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex-1",
									children: t("roleMenu.messages")
								}),
								unreadMessagesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "tabular-nums text-xs font-semibold text-[#0F4C45]",
									children: unreadMessagesCount
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/account/favorites",
							onClick: () => setOpen(false),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "size-4 text-[#0F4C45]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex-1",
									children: t("roleMenu.favorites")
								}),
								app.favorites.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "tabular-nums text-xs text-neutral-500",
									children: app.favorites.length
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/account/notifications",
							onClick: () => setOpen(false),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4 text-[#0F4C45]" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex-1",
									children: t("roleMenu.notifications")
								}),
								unreadNotifsCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "tabular-nums text-xs font-semibold text-[#0F4C45]",
									children: unreadNotifsCount
								})
							]
						})
					}),
					!isInsideHostCabinet && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
					!isInsideHostCabinet && (isHost || session.isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						"data-testid": "role-menu-host-cabinet",
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/host",
							onClick: () => {
								if (!session.isAdmin) setRole("host");
								setOpen(false);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-4 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex-1 font-medium",
								children: [t("roleMenu.hostTitle"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[11px] font-normal text-neutral-600",
									children: t("roleMenu.hostSettlements")
								})]
							})]
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/host",
							onClick: () => setOpen(false),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4 text-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1 font-medium",
								children: t("roleMenu.becomeHostFull")
							})]
						})
					})),
					session.isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
						asChild: true,
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/control",
							onClick: () => {
								setRole("admin");
								setOpen(false);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4 text-slate-900" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex-1 font-medium",
								children: [t("roleMenu.adminTitle"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[11px] font-normal text-neutral-600",
									children: "ROVVELA CONTROL"
								})]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
						className: "min-h-[44px] cursor-pointer rounded-xl px-2.5 text-destructive focus:text-destructive",
						onSelect: handleSignOut,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), t("nav.logout")]
					})
				] })
			]
		})]
	});
}
//#endregion
export { RoleMenu as t };
