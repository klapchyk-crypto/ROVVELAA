import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { Jt as setRole, t as Button, vn as useAuthSession } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { n as useHydrated } from "../_libs/tanstack__react-router2.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react66.mjs";
import { a as Logo } from "./primitives-Cs6QUE0z.mjs";
import { t as EmailVerificationCard } from "./email-verification-card-DFT_xmYW.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-TXieL07m.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function AdminEntryPage() {
	const hydrated = useHydrated();
	const session = useAuthSession();
	const navigate = useNavigate();
	(0, import_react.useEffect)(() => {
		if (!hydrated || !session.authReady) return;
		if (session.uid && session.emailVerified && session.isAdmin) {
			setRole("admin");
			navigate({
				to: "/control",
				replace: true
			});
		}
	}, [
		hydrated,
		session.authReady,
		session.uid,
		session.emailVerified,
		session.isAdmin,
		navigate
	]);
	if (!hydrated || !session.authReady || session.syncing && !session.accountRole) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas grid min-h-screen place-items-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-8 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" })
	});
	if (!session.uid) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas grid min-h-screen place-items-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet w-full max-w-md animate-rise rounded-3xl p-7",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "CONTROL" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-6 text-xl font-semibold text-neutral-950",
					children: "Вхід в адміністративну панель"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-neutral-600",
					children: "Авторизуйтеся через єдину сторінку входу ROVVELA. Після перевірки ролі адміністраторів автоматично спрямовує в панель керування."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						className: "h-11 flex-1 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/login",
							children: "Перейти до входу"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						asChild: true,
						className: "h-11 rounded-xl bg-white/60",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							children: "На головну"
						})
					})]
				})
			]
		})
	});
	if (!session.emailVerified) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas grid min-h-screen place-items-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg animate-rise",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-3 flex justify-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "CONTROL" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmailVerificationCard, {})]
		})
	});
	if (!session.isAdmin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas grid min-h-screen place-items-center px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet w-full max-w-md animate-rise rounded-3xl p-7",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "CONTROL" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex items-center gap-2 text-destructive",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold",
						children: "Доступ обмежено"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-neutral-600",
					children: "Розділ /admin доступний лише користувачам із підтвердженою роллю адміністратора."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						asChild: true,
						className: "h-11 flex-1 rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/",
							search: {},
							children: "На головну карту"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						asChild: true,
						className: "h-11 rounded-xl bg-white/60",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/account/bookings",
							children: "Мої бронювання"
						})
					})]
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas grid min-h-screen place-items-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-8 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" })
	});
}
//#endregion
export { AdminEntryPage as component };
