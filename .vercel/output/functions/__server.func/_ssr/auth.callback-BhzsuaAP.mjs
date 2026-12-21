import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Bt as setPasswordRecoveryMode, P as getState, Vt as setRole, Yt as syncAuthCallbackSession, _ as completeAuthCallback, i as activateHostCapability, r as acceptLegalDocuments, t as Button, v as consumePendingOAuthRole, x as currentUser } from "./store-Cla9U4rO.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~h6frbg68+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as CircleCheck } from "../_libs/lucide-react22.mjs";
import { n as LogIn } from "../_libs/lucide-react24.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react56.mjs";
import { a as TravelShell } from "./TravelShell-CC3bfBJu.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/auth.callback-BhzsuaAP.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function AuthCallbackPage() {
	const navigate = useNavigate();
	const [status, setStatus] = (0, import_react.useState)("loading");
	const [errorMessage, setErrorMessage] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		let active = true;
		const run = async () => {
			const result = await completeAuthCallback();
			if (!active) return;
			if (result.errorMessage) {
				setErrorMessage(result.errorMessage);
				setStatus("error");
				return;
			}
			if (result.isRecovery) {
				setPasswordRecoveryMode(true);
				await syncAuthCallbackSession(result.user);
				if (!active) return;
				navigate({
					to: "/login",
					replace: true
				});
				return;
			}
			const synced = await syncAuthCallbackSession(result.user);
			if (!active) return;
			if (!synced.uid) {
				setStatus("confirmed_login");
				return;
			}
			if (!synced.emailVerified) {
				navigate({
					to: "/login",
					replace: true
				});
				return;
			}
			const pendingOAuthRole = consumePendingOAuthRole();
			const me = currentUser(getState());
			if (me && !me.legalAcceptedAt) try {
				acceptLegalDocuments("2.0");
			} catch {}
			if (pendingOAuthRole === "host" && !synced.isAdmin && synced.accountRole !== "host") try {
				activateHostCapability();
			} catch {}
			toast.success("Авторизацію успішно завершено");
			if (synced.isAdmin) {
				setRole("admin");
				navigate({
					to: "/control",
					replace: true
				});
				return;
			}
			if (synced.accountRole === "host" || pendingOAuthRole === "host") {
				setRole("host");
				navigate({
					to: "/host",
					replace: true
				});
				return;
			}
			setRole("traveler");
			navigate({
				to: "/account",
				replace: true
			});
		};
		run();
		return () => {
			active = false;
		};
	}, [navigate]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelShell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mx-auto max-w-md py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet rounded-3xl p-7 text-center",
			children: [
				status === "loading" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto size-9 animate-spin rounded-full border-2 border-border border-t-primary" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-5 text-xl font-semibold",
						children: "Завершуємо авторизацію…"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted-foreground",
						children: "Перевіряємо сесію та перенаправляємо вас до відповідного розділу ROVVELA."
					})
				] }),
				status === "confirmed_login" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mx-auto grid size-11 place-items-center rounded-full bg-success/15 text-success",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-4 text-xl font-semibold",
						children: "Пошту підтверджено"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted-foreground",
						children: "Увійдіть у свій обліковий запис ROVVELA, щоб продовжити роботу."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 flex flex-col gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							asChild: true,
							className: "w-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/login",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, {}), " Перейти до входу"]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							asChild: true,
							className: "w-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								search: {},
								children: "На головну"
							})
						})]
					})
				] }),
				status === "error" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mx-auto grid size-11 place-items-center rounded-full bg-destructive/10 text-destructive",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-6" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-4 text-xl font-semibold",
						children: "Не вдалося завершити вхід"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted-foreground",
						children: errorMessage || "Посилання недійсне або його термін дії минув. Спробуйте увійти повторно."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 flex flex-col gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							asChild: true,
							className: "w-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/login",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, {}), " Повернутися до входу"]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							asChild: true,
							className: "w-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								search: {},
								children: "На головну"
							})
						})]
					})
				] })
			]
		})
	}) });
}
//#endregion
export { AuthCallbackPage as component };
