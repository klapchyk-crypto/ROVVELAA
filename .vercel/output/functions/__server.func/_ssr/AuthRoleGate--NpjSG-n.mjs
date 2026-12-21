import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as getCurrentHostAgreementVersion, L as hasAcceptedCurrentHostAgreement, Vt as setRole, i as activateHostCapability, n as acceptHostLegalAgreement, on as useApp, sn as useAuthSession, t as Button, un as verifyServerAdminAccess, x as currentUser } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~dy6t1tjp+[...].mjs";
import { n as useHydrated } from "../_libs/tanstack__react-router2.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as CircleCheck } from "../_libs/lucide-react22.mjs";
import { t as ShieldAlert } from "../_libs/lucide-react56.mjs";
import { t as EmailVerificationCard } from "./email-verification-card-DMpfqPg4.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AuthRoleGate--NpjSG-n.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Headless access, email-verification, host-agreement, and server-verified admin guard.
* Automatically synchronizes active cabinet role for authenticated users without extra role pickers.
*/
function AuthRoleGate({ requiredRole, productLabel, children }) {
	const app = useApp();
	const { t } = useI18n();
	const session = useAuthSession();
	const hydrated = useHydrated();
	const navigate = useNavigate();
	const [hostAgreedChecked, setHostAgreedChecked] = (0, import_react.useState)(false);
	const [serverAdminStatus, setServerAdminStatus] = (0, import_react.useState)(requiredRole === "admin" ? "checking" : "ok");
	const me = currentUser(app);
	const hostAgreementVersion = getCurrentHostAgreementVersion(app);
	const canAutoEnterWorkspace = session.authReady && Boolean(session.uid) && session.emailVerified && (requiredRole === "traveler" || requiredRole === "admin" && session.isAdmin || requiredRole === "host" && (session.isAdmin || session.canHost || session.accountRole === "host" || me?.role === "host"));
	(0, import_react.useEffect)(() => {
		if (!canAutoEnterWorkspace) return;
		if (requiredRole === "traveler") {
			if (!app.role) setRole(session.isAdmin ? "admin" : session.accountRole === "host" ? "host" : "traveler");
			return;
		}
		if (app.role !== requiredRole) setRole(requiredRole);
	}, [
		canAutoEnterWorkspace,
		app.role,
		requiredRole,
		session.isAdmin,
		session.accountRole
	]);
	(0, import_react.useEffect)(() => {
		if (requiredRole !== "admin") {
			setServerAdminStatus("ok");
			return;
		}
		if (!session.authReady || !session.uid || !session.emailVerified) {
			setServerAdminStatus("idle");
			return;
		}
		if (!session.isAdmin) {
			setServerAdminStatus("denied");
			return;
		}
		let active = true;
		setServerAdminStatus("checking");
		verifyServerAdminAccess().then((res) => {
			if (!active) return;
			if (res.verifiedByServer) setServerAdminStatus(res.authorized ? "ok" : "denied");
			else setServerAdminStatus(session.isAdmin ? "ok" : "denied");
		}).catch(() => {
			if (!active) return;
			setServerAdminStatus("denied");
		});
		return () => {
			active = false;
		};
	}, [
		requiredRole,
		session.authReady,
		session.uid,
		session.emailVerified,
		session.isAdmin
	]);
	if (!hydrated || !session.authReady || session.syncing && !session.accountRole && session.uid) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas flex min-h-screen items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet flex flex-col items-center gap-3 rounded-3xl px-8 py-6 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-neutral-600",
				children: "Завантаження кабінету…"
			})]
		})
	});
	if (!session.uid) {
		const title = requiredRole === "admin" ? t("nav.adminPanel") : requiredRole === "host" ? t("nav.hostCabinet") : t("auth.loginRequired");
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rovvela-canvas flex min-h-screen items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet w-full max-w-md rounded-3xl p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold uppercase tracking-wider text-[#0F4C45]",
						children: productLabel
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-2 font-display text-2xl font-semibold tracking-tight text-neutral-950",
						children: title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2.5 text-sm leading-relaxed text-neutral-600",
						children: t("auth.loginPrompt")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-wrap gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "h-11 rounded-xl bg-[#0F4C45] px-5 text-white hover:bg-[#0B3B35]",
							onClick: () => void navigate({ to: "/login" }),
							children: t("auth.signInBtn")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							className: "h-11 rounded-xl bg-white/60",
							onClick: () => void navigate({
								to: "/",
								search: {}
							}),
							children: t("common.backHome")
						})]
					})
				]
			})
		});
	}
	if (!session.emailVerified) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rovvela-canvas flex min-h-screen items-center justify-center p-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "w-full max-w-lg",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmailVerificationCard, {})
		})
	});
	if (requiredRole === "admin") {
		if (serverAdminStatus === "checking") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rovvela-canvas flex min-h-screen items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet flex flex-col items-center gap-3 rounded-3xl px-8 py-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-slate-900" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-neutral-600",
					children: "Перевірка прав адміністратора…"
				})]
			})
		});
		if (!session.isAdmin || serverAdminStatus === "denied") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rovvela-canvas flex min-h-screen items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet w-full max-w-md rounded-3xl p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-4 grid size-10 place-items-center rounded-xl bg-red-500/10 text-red-700",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-xl font-semibold text-neutral-950",
						children: t("auth.accessDenied")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm leading-relaxed text-neutral-600",
						children: t("auth.adminRequired")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-wrap gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							className: "bg-white/60",
							onClick: () => void navigate({ to: "/account/profile" }),
							children: t("roleMenu.profile")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => void navigate({
								to: "/",
								search: {}
							}),
							children: t("common.backHome")
						})]
					})
				]
			})
		});
	}
	if (requiredRole === "host") {
		const canBeHost = Boolean(session.isAdmin || session.canHost || session.accountRole === "host" || me?.role === "host");
		const hasAgreement = me ? hasAcceptedCurrentHostAgreement(me, app.legalDocs) : false;
		if (!canBeHost || !hasAgreement) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rovvela-canvas flex min-h-screen items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass-sheet w-full max-w-xl rounded-3xl p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold uppercase tracking-wider text-[#0F4C45]",
						children: "ROVVELA HOST"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-2 font-display text-2xl font-semibold tracking-tight text-neutral-950",
						children: "Стати власником на ROVVELA"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-sm leading-relaxed text-neutral-600",
						children: [
							"Підключіть розділ власника до вашого поточного акаунта без створення нового профілю: публікуйте житло по всій Україні, керуйте календарем, приймайте прямі оплати та відстежуйте комісію ROVVELA ",
							app.settings.commissionPct,
							"% за фактично завершені проживання."
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/70 bg-white/60 p-4 text-xs leading-relaxed text-neutral-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: hostAgreedChecked,
							onChange: (e) => setHostAgreedChecked(e.target.checked),
							className: "mt-0.5 size-4 rounded border-neutral-300 accent-[#0F4C45]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Я приймаю",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/legal/$slug",
								params: { slug: "host-terms" },
								className: "font-semibold text-neutral-950 underline",
								children: [
									"Умови співпраці власника з ROVVELA (v",
									hostAgreementVersion,
									")"
								]
							}),
							", правила прямих розрахунків із гостями та порядок сплати комісії",
							" ",
							app.settings.commissionPct,
							"% після двостороннього підтвердження проживання."
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-wrap gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
							disabled: !hostAgreedChecked,
							onClick: () => {
								try {
									if (!canBeHost) activateHostCapability();
									acceptHostLegalAgreement(hostAgreementVersion);
									setRole("host");
									toast.success("Кабінет власника підключено до вашого акаунта");
								} catch (err) {
									toast.error(err instanceof Error ? err.message : "Не вдалося підключити кабінет власника");
								}
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }), " Стати власником"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => void navigate({
								to: "/",
								search: {}
							}),
							children: "Повернутися на головну"
						})]
					})
				]
			})
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
//#endregion
export { AuthRoleGate as t };
