import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Mt as resendEmailVerification, gn as useAuthSession, m as checkEmailVerification, rt as logoutAccount, t as Button } from "./store-CFgGLtEd.mjs";
import { t as LogOut } from "../_libs/lucide-react43.mjs";
import { t as MailCheck } from "../_libs/lucide-react44.mjs";
import { t as RefreshCw } from "../_libs/lucide-react53.mjs";
import { t as Send } from "../_libs/lucide-react56.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/email-verification-card-3j5uA7Bi.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function EmailVerificationCard({ compact = false }) {
	const session = useAuthSession();
	const [checking, setChecking] = (0, import_react.useState)(false);
	const [resending, setResending] = (0, import_react.useState)(false);
	const handleCheck = async () => {
		setChecking(true);
		try {
			if (await checkEmailVerification()) toast.success("Електронну пошту підтверджено! Доступ до ROVVELA відкрито.");
			else toast.info("Пошту ще не підтверджено. Відкрийте посилання у листі (перевірте також «Спам»).");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося перевірити статус пошти");
		} finally {
			setChecking(false);
		}
	};
	const handleResend = async () => {
		setResending(true);
		try {
			if (await resendEmailVerification()) toast.success(`Лист для підтвердження надіслано на ${session.email ?? "вашу пошту"}`);
			else {
				toast.info("Пошта вже підтверджена — оновлюємо сесію");
				await checkEmailVerification();
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати лист повторно");
		} finally {
			setResending(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: compact ? "space-y-3 rounded-lg border border-ember/40 bg-ember/10 p-4 text-sm" : "mt-6 rounded-xl border border-ember/40 bg-card p-6 shadow-(--shadow-card)",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "grid size-10 shrink-0 place-items-center rounded-lg bg-forest-deep text-ember",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MailCheck, { className: "size-5" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Підтвердіть електронну пошту"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: [
						"Ми надіслали лист підтвердження на",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-foreground",
							children: session.email
						}),
						". Щоб бронювати житло, публікувати об'єкти та керувати кабінетом, перейдіть за посиланням у листі."
					]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 flex flex-wrap gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: compact ? "sm" : "default",
					disabled: checking || resending,
					onClick: () => void handleCheck(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: checking ? "animate-spin" : "" }), checking ? "Перевіряємо…" : "Я підтвердив пошту"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: compact ? "sm" : "default",
					variant: "outline",
					disabled: checking || resending,
					onClick: () => void handleResend(),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, {}), resending ? "Надсилаємо…" : "Надіслати лист повторно"]
				}),
				!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "ghost",
					disabled: checking || resending,
					onClick: () => void logoutAccount().then(() => {
						toast.success("Ви вийшли з акаунта");
					}),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {}), " Вийти"]
				})
			]
		})]
	});
}
//#endregion
export { EmailVerificationCard as t };
