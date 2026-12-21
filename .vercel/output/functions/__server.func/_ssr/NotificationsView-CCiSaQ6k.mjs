import { i as __toESM } from "../_runtime.mjs";
import { A as fmtDate } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { $ as markSingleNotificationRead, Z as markAppNotificationsRead, on as useApp, t as Button, x as currentUser } from "./store-CcOlJALG.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { t as CheckCheck } from "../_libs/lucide-react17.mjs";
import { c as Panel, i as EmptyState, n as CabinetHeader, o as FilterTabs } from "./primitives-CwNvEkNc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/NotificationsView-CCiSaQ6k.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function NotificationsView({ role }) {
	const app = useApp();
	const me = currentUser(app);
	const navigate = useNavigate();
	const [tab, setTab] = (0, import_react.useState)("all");
	const items = (0, import_react.useMemo)(() => {
		return app.notifications.filter((n) => {
			if (role === "admin") return n.role === "admin" || !n.userId;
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CabinetHeader, {
				title: "Сповіщення",
				subtitle: "Оперативні оновлення бронювань, підтверджень проживання та комісій ROVVELA.",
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
					description: "Тут з'являться сповіщення про нові бронювання, підтвердження оплати та системні події."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-neutral-100",
					children: visible.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${n.read ? "bg-white" : "bg-[#0F4C45]/[0.03]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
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
								onClick: () => {
									if (!n.read) markSingleNotificationRead(n.id);
									const raw = n.link.trim();
									const normalized = raw === "/control/finance" || raw === "/admin/finance" ? "/control/commissions" : raw === "/host/finance" || raw === "/host/finances" ? "/host/income" : raw === "/bookings" ? "/account/bookings" : raw.startsWith("/") ? raw : "/";
									navigate({ to: normalized });
								},
								children: "Відкрити"
							}), !n.read && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "ghost",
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
