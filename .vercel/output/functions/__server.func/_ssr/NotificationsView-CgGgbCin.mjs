import { i as __toESM } from "../_runtime.mjs";
import { N as fmtDate } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { C as currentUser, E as disablePushNotifications, M as getAccessToken, Q as isPushSupported, R as getNotificationPermission, _n as useApp, at as markAppNotificationsRead, k as enablePushNotifications, ot as markSingleNotificationRead, t as Button } from "./store-Dq-N5U6i.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as BellOff } from "../_libs/lucide-react8.mjs";
import { t as BellRing } from "../_libs/lucide-react9.mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { t as CheckCheck } from "../_libs/lucide-react17.mjs";
import { a as EmptyState, l as Panel, r as CabinetHeader, s as FilterTabs } from "./primitives-BSMzPKTD.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/NotificationsView-CgGgbCin.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function normalizeNotificationLink(rawLink) {
	const trimmed = rawLink.trim();
	const safePath = trimmed.startsWith("/") && !trimmed.startsWith("//") ? trimmed : "/";
	try {
		const parsed = new URL(safePath, "https://rovvela.local");
		let pathname = parsed.pathname;
		if (pathname === "/control/finance" || pathname === "/admin/finance") pathname = "/control/commissions";
		else if (pathname === "/host/finance" || pathname === "/host/finances") pathname = "/host/commissions";
		else if (pathname === "/bookings") pathname = "/account/bookings";
		const search = {};
		parsed.searchParams.forEach((value, key) => {
			if (value) search[key] = value;
		});
		return {
			pathname,
			search
		};
	} catch {
		return {
			pathname: "/",
			search: {}
		};
	}
}
function NotificationsView({ role }) {
	const app = useApp();
	const me = currentUser(app);
	const navigate = useNavigate();
	const [tab, setTab] = (0, import_react.useState)("all");
	const [pushSupported, setPushSupported] = (0, import_react.useState)(false);
	const [pushPermission, setPushPermission] = (0, import_react.useState)("unsupported");
	const [pushBusy, setPushBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setPushSupported(isPushSupported());
		setPushPermission(getNotificationPermission());
	}, []);
	const items = (0, import_react.useMemo)(() => {
		return app.notifications.filter((n) => {
			if (role === "admin") return n.role === "admin" || !n.userId;
			if (n.isTest) return false;
			if (!me) return false;
			const matchesUser = n.userId === me.id || me.uid && n.userUid === me.uid;
			return Boolean(matchesUser && (!n.role || n.role === role));
		}).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
	}, [
		app.notifications,
		me,
		role
	]);
	const unreadCount = items.filter((n) => !n.read).length;
	const visible = tab === "unread" ? items.filter((n) => !n.read) : items;
	const handleOpenNotification = (id, read, link) => {
		if (!read) markSingleNotificationRead(id);
		if (!link) return;
		const { pathname, search } = normalizeNotificationLink(link);
		navigate({
			to: pathname,
			search
		});
	};
	const handleEnablePush = async () => {
		setPushBusy(true);
		try {
			const token = await getAccessToken();
			const res = await enablePushNotifications(token);
			setPushPermission(getNotificationPermission());
			if (res.permission === "granted" && res.persistedOnServer) toast.success("Push-сповіщення увімкнено та прив'язано до вашого акаунта");
			else if (res.permission === "granted" && res.subscribed) toast.success("Сповіщення браузера увімкнено");
			else if (res.permission === "granted") toast.info("Сповіщення браузера увімкнено (серверний Web Push очікує VAPID-ключі)");
			else if (res.permission === "denied") toast.error("Доступ до сповіщень заблоковано в налаштуваннях браузера");
			else toast.error("Не вдалося увімкнути Push-сповіщення на цьому пристрої");
		} catch {
			toast.error("Помилка активації Push-сповіщень");
		} finally {
			setPushBusy(false);
		}
	};
	const handleDisablePush = async () => {
		setPushBusy(true);
		try {
			const token = await getAccessToken();
			await disablePushNotifications(token);
			toast.success("Push-підписку на цьому пристрої вимкнено");
		} catch {
			toast.error("Не вдалося вимкнути Push-підписку");
		} finally {
			setPushBusy(false);
		}
	};
	const subtitleText = role === "traveler" ? "Оперативні оновлення щодо ваших бронювань та повідомлень від власників." : "Оперативні оновлення щодо заявок на бронювання, завершення проживання та комісій ROVVELA.";
	const emptyDescription = role === "traveler" ? "Тут з'являться сповіщення про статуси ваших бронювань та повідомлення від власників." : "Тут з'являться сповіщення про нові заявки на бронювання, завершення проживання та комісії ROVVELA.";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CabinetHeader, {
				title: "Сповіщення",
				subtitle: subtitleText,
				actions: unreadCount > 0 && me ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						markAppNotificationsRead(me.id);
						toast.success("Усі сповіщення позначено прочитаними");
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "size-4" }),
						" Прочитати всі (",
						unreadCount,
						")"
					]
				}) : null
			}),
			pushSupported && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "push-notifications-bar",
				className: "flex flex-col gap-3 rounded-2xl border border-neutral-200/80 bg-white/85 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid size-9 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]",
						children: pushPermission === "denied" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellOff, { className: "size-4 text-red-700" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "size-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-neutral-950",
							children: pushPermission === "granted" ? "Push-сповіщення браузера активні" : pushPermission === "denied" ? "Push-сповіщення заблоковані в браузері" : "Увімкніть Push-сповіщення"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-neutral-600",
							children: pushPermission === "granted" ? role === "traveler" ? "Ви отримуватимете оновлення щодо ваших бронювань та повідомлень від власників." : "Ви отримуватимете нагадування про нові заявки та підтвердження проживання." : pushPermission === "denied" ? "Дозвольте сповіщення для rovvela у налаштуваннях браузера, щоб отримувати нагадування." : role === "traveler" ? "Отримуйте миттєві оновлення про підтвердження бронювань та повідомлення." : "Отримуйте миттєві сповіщення про нові заявки та завершення проживання."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex shrink-0 items-center gap-2",
					children: [pushPermission !== "granted" && pushPermission !== "denied" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						size: "sm",
						disabled: pushBusy,
						onClick: () => void handleEnablePush(),
						className: "min-h-[40px] rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellRing, { className: "size-4" }), " Увімкнути Push"]
					}), pushPermission === "granted" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						size: "sm",
						variant: "outline",
						disabled: pushBusy,
						onClick: () => void handleDisablePush(),
						className: "min-h-[40px] rounded-xl bg-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BellOff, { className: "size-4" }), " Вимкнути"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterTabs, {
				value: tab,
				onChange: setTab,
				options: [{
					value: "all",
					label: "Усі",
					count: items.length
				}, {
					value: "unread",
					label: "Непрочитані",
					count: unreadCount
				}]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				noPadding: true,
				children: visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: Bell,
					title: tab === "unread" ? "Немає непрочитаних сповіщень" : "Сповіщень поки немає",
					description: emptyDescription
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-neutral-100",
					children: visible.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": `notification-item-${n.id}`,
						className: `flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${n.read ? "bg-white" : "bg-[#0F4C45]/[0.03]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: n.link ? "button" : void 0,
							tabIndex: n.link ? 0 : void 0,
							onClick: () => {
								if (n.link) handleOpenNotification(n.id, n.read, n.link);
							},
							onKeyDown: (e) => {
								if (n.link && (e.key === "Enter" || e.key === " ")) {
									e.preventDefault();
									handleOpenNotification(n.id, n.read, n.link);
								}
							},
							className: `min-w-0 flex-1 ${n.link ? "cursor-pointer" : ""}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 text-xs text-neutral-500",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: n.read ? "text-neutral-500" : "font-semibold text-[#0F4C45]",
											children: n.read ? "Прочитано" : "Нове"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums",
											children: fmtDate(n.createdAt)
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm font-semibold text-neutral-950",
									children: n.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-sm leading-relaxed text-neutral-600",
									children: n.body
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex shrink-0 items-center gap-2",
							children: [n.link && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								className: "min-h-[40px] rounded-xl",
								onClick: () => handleOpenNotification(n.id, n.read, n.link),
								children: "Відкрити"
							}), !n.read && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
								className: "min-h-[40px] rounded-xl",
								onClick: () => markSingleNotificationRead(n.id),
								children: "Прочитано"
							})]
						})]
					}, n.id))
				})
			})
		]
	});
}
//#endregion
export { NotificationsView as t };
