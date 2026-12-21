import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as getCurrentHostAgreementVersion, G as isSupabaseConfigured, J as loginWithEmailAccount, T as fetchAuthProviderAvailability, Vt as setRole, X as logoutAccount, Y as loginWithGoogle, g as cn, jt as sendResetPasswordEmail, on as useApp, sn as useAuthSession, t as Button, x as currentUser, yt as registerWithEmailAccount } from "./store-Cla9U4rO.mjs";
import { n as useI18n } from "./i18n-DdBwk13G.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-Cbwxi5mn~AdminAnalyticsAndPeople-BQEpM_Po~AdminInven~h6frbg68+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react2.mjs";
import { t as ArrowRight } from "../_libs/lucide-react3.mjs";
import { t as Building2 } from "../_libs/lucide-react11.mjs";
import { t as CircleCheck } from "../_libs/lucide-react22.mjs";
import { t as Compass } from "../_libs/lucide-react27.mjs";
import { t as EyeOff } from "../_libs/lucide-react32.mjs";
import { n as Eye, t as Mail } from "../_libs/lucide-react33.mjs";
import { t as House } from "../_libs/lucide-react37.mjs";
import { t as KeyRound } from "../_libs/lucide-react39.mjs";
import { t as Lock } from "../_libs/lucide-react42.mjs";
import { t as RefreshCw } from "../_libs/lucide-react52.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react57.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react60.mjs";
import { t as UserRound } from "../_libs/lucide-react61.mjs";
import { d as fieldInputClass } from "./primitives-Wi5UnNOl.mjs";
import { t as EmailVerificationCard } from "./email-verification-card-DMpfqPg4.mjs";
import { t as LanguageSwitcher } from "./language-switcher-DTwWRAS0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/login-BZCfL3P_.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function GoogleBrandIcon({ className = "size-5 shrink-0" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 24 24",
		className,
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#4285F4",
				d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#34A853",
				d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#FBBC05",
				d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#EA4335",
				d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
			})
		]
	});
}
function normalizeEmailInput(email) {
	return email.trim().toLowerCase();
}
function isValidEmailFormat(email) {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function LoginPage() {
	const app = useApp();
	const { t } = useI18n();
	const session = useAuthSession();
	const navigate = useNavigate();
	const me = currentUser(app);
	const supabaseReady = isSupabaseConfigured();
	const hostAgreementVersion = getCurrentHostAgreementVersion(app);
	const [mode, setMode] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "login";
		const params = new URLSearchParams(window.location.search);
		if (params.get("mode") === "register") return "register";
		if (params.get("mode") === "reset") return "reset";
		return "login";
	});
	const [registerRole, setRegisterRole] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "traveler";
		return new URLSearchParams(window.location.search).get("role") === "host" ? "host" : "traveler";
	});
	const [name, setName] = (0, import_react.useState)("");
	const [phone, setPhone] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [acceptedUserTerms, setAcceptedUserTerms] = (0, import_react.useState)(false);
	const [acceptedPrivacy, setAcceptedPrivacy] = (0, import_react.useState)(false);
	const [acceptedHostTerms, setAcceptedHostTerms] = (0, import_react.useState)(false);
	const [hostTermsError, setHostTermsError] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [oauthBusy, setOauthBusy] = (0, import_react.useState)(null);
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [resetSentTo, setResetSentTo] = (0, import_react.useState)(null);
	const [providers, setProviders] = (0, import_react.useState)(null);
	const [checkingProviders, setCheckingProviders] = (0, import_react.useState)(false);
	const refreshProviders = (0, import_react.useCallback)(async (force = false) => {
		setCheckingProviders(true);
		try {
			const result = await fetchAuthProviderAvailability(force);
			setProviders(result);
		} finally {
			setCheckingProviders(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		if (!supabaseReady) return;
		refreshProviders(true);
	}, [supabaseReady, refreshProviders]);
	(0, import_react.useEffect)(() => {
		if (!session.uid || !session.emailVerified || session.syncing) return;
		if (session.isAdmin) {
			setRole("admin");
			navigate({
				to: "/control",
				replace: true
			});
			return;
		}
		if (session.accountRole === "host") {
			setRole("host");
			navigate({
				to: "/host",
				replace: true
			});
			return;
		}
		if (session.accountRole === "traveler") {
			setRole("traveler");
			navigate({
				to: "/account",
				replace: true
			});
		}
	}, [
		session.uid,
		session.emailVerified,
		session.syncing,
		session.isAdmin,
		session.accountRole,
		navigate
	]);
	const handleGoogleLogin = async () => {
		setFormError(null);
		setHostTermsError(null);
		if (mode === "register" && registerRole === "host" && !acceptedHostTerms) {
			const msg = "Щоб зареєструватися як власник житла, прийміть Умови співпраці власника (v3.0).";
			setHostTermsError(msg);
			toast.error(msg);
			return;
		}
		setOauthBusy("google");
		try {
			await loginWithGoogle(mode === "register" ? { requestedRole: registerRole } : void 0);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Не вдалося продовжити через Google";
			setFormError(msg);
			toast.error(msg);
			setOauthBusy(null);
		}
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setFormError(null);
		setHostTermsError(null);
		setResetSentTo(null);
		const normalizedEmail = normalizeEmailInput(email);
		if (!isValidEmailFormat(normalizedEmail)) {
			setFormError("Введіть коректну електронну адресу (наприклад, name@example.com).");
			return;
		}
		if (mode === "reset") {
			setBusy(true);
			try {
				await sendResetPasswordEmail(normalizedEmail);
				setResetSentTo(normalizedEmail);
				toast.success("Інструкцію для відновлення пароля надіслано на пошту");
			} catch (err) {
				const msg = err instanceof Error ? err.message : "Не вдалося надіслати лист для відновлення";
				setFormError(msg);
				toast.error(msg);
			} finally {
				setBusy(false);
			}
			return;
		}
		if (password.length < 6) {
			setFormError("Пароль має містити щонайменше 6 символів.");
			return;
		}
		if (mode === "register") {
			if (name.trim().length < 2) {
				setFormError("Вкажіть ваше ім'я (мінімум 2 символи).");
				return;
			}
			if (password !== confirmPassword) {
				setFormError("Паролі не збігаються. Перевірте введені дані.");
				return;
			}
			if (!acceptedUserTerms || !acceptedPrivacy) {
				setFormError("Підтвердіть згоду з Угодою користувача та Політикою конфіденційності.");
				return;
			}
			if (registerRole === "host" && !acceptedHostTerms) {
				setHostTermsError("Для реєстрації власника необхідно прийняти Умови співпраці (v3.0).");
				return;
			}
			setBusy(true);
			try {
				if ((await registerWithEmailAccount(name.trim(), normalizedEmail, password, { requestedRole: registerRole })).verificationSent) toast.success("Акаунт створено! Перевірте вашу пошту, щоб підтвердити email.");
				else toast.success("Вітаємо в ROVVELA!");
			} catch (err) {
				const msg = err instanceof Error ? err.message : "Не вдалося завершити реєстрацію";
				setFormError(msg);
				toast.error(msg);
			} finally {
				setBusy(false);
			}
			return;
		}
		setBusy(true);
		try {
			await loginWithEmailAccount(normalizedEmail, password);
			toast.success("Вхід виконано успішно");
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Невірний email або пароль";
			setFormError(msg);
			toast.error(msg);
		} finally {
			setBusy(false);
		}
	};
	const googleAvailable = providers?.loaded ? providers.google : true;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rovvela-canvas relative flex min-h-screen flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
			className: "glass-nav sticky top-0 z-20 border-b",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/",
						search: {},
						className: "inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-neutral-700 transition-colors hover:text-neutral-950",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("nav.map") })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						search: {},
						className: "font-display text-lg font-bold tracking-tight text-neutral-950",
						children: "ROVVELAA"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSwitcher, { compact: true })
					})
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
			className: "mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-6 lg:col-span-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold uppercase tracking-[0.16em] text-[#0F4C45]",
								children: "Платформа подорожей Україною"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-3xl font-semibold tracking-tight text-neutral-950 text-balance sm:text-4xl lg:text-[42px] lg:leading-[1.12]",
								children: mode === "register" ? "Створіть акаунт і відкрийте найкраще житло" : mode === "reset" ? "Відновлення доступу до ROVVELA" : "Повертайтеся до подорожей та ваших об'єктів"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "max-w-lg text-sm leading-relaxed text-neutral-600 sm:text-base",
								children: "Будинки в Карпатах, глемпінги, апартаменти та котеджі напряму від власників. Оплата проживання безпосередньо власнику при заселенні — без прихованих доплат для мандрівника."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden gap-3 sm:grid sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card rounded-2xl p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid size-10 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "size-5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 font-display text-sm font-semibold text-neutral-950",
									children: "Для мандрівників"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs leading-relaxed text-neutral-600",
									children: "Інтерактивна карта, обране житло, зручний календар поїздок і прямий чат із власником."
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass-card rounded-2xl p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid size-10 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-3 font-display text-sm font-semibold text-neutral-950",
									children: "Для власників житла"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-xs leading-relaxed text-neutral-600",
									children: [
										"Професійний мобільний кабінет, гнучкий календар дат і чесна комісія",
										" ",
										app.settings.commissionPct,
										"% лише після підтвердженого проживання."
									]
								})
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "glass-sheet mx-auto w-full max-w-[460px] rounded-3xl p-6 sm:p-8",
						children: session.uid && !session.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmailVerificationCard, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								className: "h-11 w-full rounded-xl",
								onClick: () => {
									logoutAccount().then(() => toast.success("Ви вийшли з акаунта"));
								},
								children: "Вийти та змінити акаунт"
							})]
						}) : session.uid && session.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5 text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mx-auto grid size-14 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-7" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-display text-xl font-semibold text-neutral-950",
									children: ["Ви вже увійшли як ", me?.name ?? session.displayName ?? session.email]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-neutral-600",
									children: session.syncing ? "Синхронізуємо ваш профіль та роль…" : "Переходимо до вашого особистого кабінету."
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-2.5",
									children: [
										session.isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											className: "h-12 w-full rounded-xl bg-neutral-950 text-white hover:bg-neutral-800",
											onClick: () => {
												setRole("admin");
												navigate({ to: "/control" });
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4" }), " Відкрити ROVVELA CONTROL"]
										}),
										session.accountRole === "host" || session.isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											className: "h-12 w-full rounded-xl bg-[#0F4C45] text-white hover:bg-[#0B3B35]",
											onClick: () => {
												setRole("host");
												navigate({ to: "/host" });
											},
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4" }), " Кабінет власника"]
										}) : null,
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: session.accountRole !== "host" && !session.isAdmin ? "default" : "outline",
											className: cn("h-12 w-full rounded-xl", session.accountRole !== "host" && !session.isAdmin && "bg-[#0F4C45] text-white hover:bg-[#0B3B35]"),
											onClick: () => void navigate({ to: "/account" }),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-4" }), " Мої бронювання та профіль"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "outline",
											className: "h-11 w-full rounded-xl bg-white/70",
											onClick: () => void navigate({
												to: "/",
												search: {}
											}),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "size-4" }), " Пошук та карта житла"]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											variant: "ghost",
											className: "h-11 w-full rounded-xl text-neutral-600",
											onClick: () => {
												logoutAccount().then(() => {
													toast.success("Ви вийшли з облікового запису");
												});
											},
											children: "Вийти з акаунта"
										})
									]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "glass-soft grid grid-cols-2 gap-1 rounded-2xl p-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setMode("login");
											setFormError(null);
											setHostTermsError(null);
										},
										className: cn("min-h-[42px] rounded-xl text-sm font-semibold transition-all", mode === "login" ? "bg-white/95 text-neutral-950 shadow-xs" : "text-neutral-600 hover:text-neutral-950"),
										children: "Вхід"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setMode("register");
											setFormError(null);
											setHostTermsError(null);
										},
										className: cn("min-h-[42px] rounded-xl text-sm font-semibold transition-all", mode === "register" ? "bg-white/95 text-neutral-950 shadow-xs" : "text-neutral-600 hover:text-neutral-950"),
										children: "Реєстрація"
									})]
								}),
								mode === "register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-neutral-700",
										children: "Оберіть вашу роль"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												setRegisterRole("traveler");
												setHostTermsError(null);
											},
											className: cn("flex min-h-[76px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-all", registerRole === "traveler" ? "border-[#0F4C45] bg-[#0F4C45]/[0.08] shadow-xs" : "border-neutral-900/10 bg-white/55 hover:bg-white/80"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: cn("size-5", registerRole === "traveler" ? "text-[#0F4C45]" : "text-neutral-500") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-2 block text-sm font-semibold text-neutral-950",
												children: "Я мандрівник"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setRegisterRole("host"),
											className: cn("flex min-h-[76px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-all", registerRole === "host" ? "border-[#0F4C45] bg-[#0F4C45]/[0.08] shadow-xs" : "border-neutral-900/10 bg-white/55 hover:bg-white/80"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: cn("size-5", registerRole === "host" ? "text-[#0F4C45]" : "text-neutral-500") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-2 block text-sm font-semibold text-neutral-950",
												children: "Я власник житла"
											})]
										})]
									})]
								}),
								mode !== "reset" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: busy || oauthBusy !== null || !supabaseReady,
											onClick: () => void handleGoogleLogin(),
											className: "flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-neutral-900/12 bg-white/90 px-4 text-sm font-semibold text-neutral-950 shadow-xs transition-all hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoogleBrandIcon, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: oauthBusy === "google" ? "Підключення Google…" : "Продовжити з Google" })]
										}),
										providers?.loaded && !googleAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-50/75 px-3 py-2 text-[11px] text-amber-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Вхід через Google ще не активовано в налаштуваннях проєкту." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void refreshProviders(true),
												disabled: checkingProviders,
												className: "shrink-0 font-semibold underline",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: cn("size-3.5", checkingProviders && "animate-spin") })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative py-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "absolute inset-0 flex items-center",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-full border-t border-neutral-900/10" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "relative flex justify-center text-xs",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "rounded-full bg-white/80 px-3 py-0.5 text-neutral-500 backdrop-blur-sm",
													children: "або через електронну пошту"
												})
											})]
										})
									]
								}),
								!supabaseReady && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-50/80 p-3 text-xs text-amber-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Сервіс авторизації ще не налаштовано в середовищі. Перевірте конфігурацію підключення." })]
								}),
								formError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "alert",
									className: "flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 p-3 text-xs text-red-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formError })]
								}),
								resetSentTo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs text-emerald-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Лист для скидання пароля надіслано на ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: resetSentTo }),
										". Перевірте папку «Вхідні» або «Спам»."
									] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: (e) => void handleSubmit(e),
									className: "space-y-3.5",
									children: [
										mode === "register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "auth-name",
												className: "block text-xs font-medium text-neutral-700",
												children: "Ім'я та прізвище"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												id: "auth-name",
												type: "text",
												required: true,
												autoComplete: "name",
												value: name,
												onChange: (e) => setName(e.target.value),
												placeholder: "Олександр Коваленко",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "auth-phone",
												className: "block text-xs font-medium text-neutral-700",
												children: "Телефон (опційно)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												id: "auth-phone",
												type: "tel",
												autoComplete: "tel",
												value: phone,
												onChange: (e) => setPhone(e.target.value),
												placeholder: "+380 67 000 00 00",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "auth-email",
												className: "block text-xs font-medium text-neutral-700",
												children: "Електронна пошта"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													id: "auth-email",
													type: "email",
													required: true,
													autoComplete: "email",
													value: email,
													onChange: (e) => setEmail(e.target.value),
													placeholder: "name@example.com",
													className: cn(fieldInputClass, "pl-10")
												})]
											})]
										}),
										mode !== "reset" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													htmlFor: "auth-password",
													className: "block text-xs font-medium text-neutral-700",
													children: "Пароль"
												}), mode === "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setMode("reset");
														setFormError(null);
													},
													className: "text-xs font-semibold text-[#0F4C45] hover:underline",
													children: "Забули пароль?"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "relative",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														id: "auth-password",
														type: showPassword ? "text" : "password",
														required: true,
														minLength: 6,
														autoComplete: mode === "register" ? "new-password" : "current-password",
														value: password,
														onChange: (e) => setPassword(e.target.value),
														placeholder: "Мінімум 6 символів",
														className: cn("h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60", "pr-11 pl-10")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														"aria-label": showPassword ? "Сховати пароль" : "Показати пароль",
														onClick: () => setShowPassword((v) => !v),
														className: "absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900",
														children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4" })
													})
												]
											})]
										}),
										mode === "register" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "auth-password-confirm",
												className: "block text-xs font-medium text-neutral-700",
												children: "Підтвердіть пароль"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												id: "auth-password-confirm",
												type: showPassword ? "text" : "password",
												required: true,
												minLength: 6,
												autoComplete: "new-password",
												value: confirmPassword,
												onChange: (e) => setConfirmPassword(e.target.value),
												placeholder: "Повторіть пароль",
												className: "h-11 w-full rounded-xl border border-neutral-900/10 bg-white/72 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-500 backdrop-blur-md transition-all focus:border-[#0F4C45] focus:bg-white/90 focus:outline-hidden focus:ring-2 focus:ring-[#0F4C45]/18 disabled:cursor-not-allowed disabled:bg-neutral-100/60"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2.5 rounded-2xl border border-neutral-900/10 bg-white/55 p-3.5 text-xs text-neutral-700",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "flex cursor-pointer items-start gap-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: acceptedUserTerms,
														onChange: (e) => setAcceptedUserTerms(e.target.checked),
														className: "mt-0.5 size-4 rounded border-neutral-300 accent-[#0F4C45]"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Приймаю",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: "/legal/$slug",
															params: { slug: "terms" },
															className: "font-semibold text-[#0F4C45] underline",
															children: "Угоду користувача"
														}),
														" ",
														"та",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: "/legal/$slug",
															params: { slug: "public-offer" },
															className: "font-semibold text-[#0F4C45] underline",
															children: "Публічну оферту"
														})
													] })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "flex cursor-pointer items-start gap-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: acceptedPrivacy,
														onChange: (e) => setAcceptedPrivacy(e.target.checked),
														className: "mt-0.5 size-4 rounded border-neutral-300 accent-[#0F4C45]"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Погоджуюся з",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: "/legal/$slug",
															params: { slug: "privacy" },
															className: "font-semibold text-[#0F4C45] underline",
															children: "Політикою конфіденційності"
														})
													] })]
												}),
												registerRole === "host" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "flex cursor-pointer items-start gap-2.5 border-t border-neutral-900/10 pt-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: acceptedHostTerms,
														onChange: (e) => {
															setAcceptedHostTerms(e.target.checked);
															if (e.target.checked) setHostTermsError(null);
														},
														className: "mt-0.5 size-4 rounded border-neutral-300 accent-[#0F4C45]"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Приймаю",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
															to: "/legal/$slug",
															params: { slug: "host-terms" },
															className: "font-semibold text-[#0F4C45] underline",
															children: [
																"Умови співпраці власника з ROVVELA (v",
																hostAgreementVersion,
																")"
															]
														}),
														" ",
														"щодо комісії ",
														app.settings.commissionPct,
														"% після підтвердженого проживання."
													] })]
												}),
												hostTermsError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-medium text-red-700",
													children: hostTermsError
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "submit",
											disabled: busy || oauthBusy !== null || !supabaseReady,
											className: "h-12 w-full rounded-xl bg-[#0F4C45] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#0B3B35] active:scale-[0.99]",
											children: busy ? "Зачекайте…" : mode === "login" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Увійти ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })] }) : mode === "register" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Створити акаунт ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })] }) : "Надіслати лист для відновлення"
										}),
										mode === "reset" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											variant: "ghost",
											className: "h-11 w-full rounded-xl text-neutral-700",
											onClick: () => {
												setMode("login");
												setFormError(null);
												setResetSentTo(null);
											},
											children: "Повернутися до входу"
										})
									]
								})
							]
						})
					})
				})]
			})
		})]
	});
}
var SplitComponent = LoginPage;
//#endregion
export { SplitComponent as component };
