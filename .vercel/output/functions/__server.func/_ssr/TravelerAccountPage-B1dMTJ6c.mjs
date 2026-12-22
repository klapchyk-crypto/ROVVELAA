import { i as __toESM } from "../_runtime.mjs";
import { p as SITE_EMAILS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { $ as isSettlementClaimTicket, At as replyUserTicket, C as currentUser, Jt as setRole, S as createTicket, _ as cn, _n as useApp, i as activateHostCapability, it as logoutAccount, mn as updateProfile, st as markThreadRead, t as Button, vn as useAuthSession, zt as sendThreadMessage } from "./store-Dq-N5U6i.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router5.mjs";
import { t as Bell } from "../_libs/lucide-react10.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as KeyRound } from "../_libs/lucide-react41.mjs";
import { t as LogOut } from "../_libs/lucide-react47.mjs";
import { t as Mail } from "../_libs/lucide-react49.mjs";
import { t as MessageSquare } from "../_libs/lucide-react52.mjs";
import { t as Send } from "../_libs/lucide-react63.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react67.mjs";
import { t as useI18n } from "./i18n-D2bgXz2x.mjs";
import { t as Input } from "./input-DIpaNJdh.mjs";
import { t as NotificationsView } from "./NotificationsView-CgGgbCin.mjs";
import { t as Textarea } from "./textarea-BYSiDBbL.mjs";
import { r as PushNotificationsCard, t as PWAInstallButton } from "./pwa-controls-BGsqO5G9.mjs";
import { TravelerBookingsPage } from "./TravelerBookingsPage-d0iNqO3R.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelerAccountPage-B1dMTJ6c.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function TravelerInboxView({ initialTab = "chats" }) {
	const app = useApp();
	const [tab, setTab] = (0, import_react.useState)(initialTab);
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [draft, setDraft] = (0, import_react.useState)("");
	const me = currentUser(app);
	(0, import_react.useEffect)(() => {
		setTab(initialTab);
	}, [initialTab]);
	const myThreads = (0, import_react.useMemo)(() => {
		if (!me) return [];
		return app.threads.filter((t) => t.travelerId === me.id || me.uid && t.travelerUid === me.uid).sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));
	}, [app.threads, me]);
	const activeThread = myThreads.find((t) => t.id === selectedId) ?? myThreads[0] ?? null;
	const unreadNotifs = me ? app.notifications.filter((n) => (n.userId === me.id || me.uid && n.userUid === me.uid) && (!n.role || n.role === "traveler") && !n.read).length : 0;
	const handleSelectThread = (id) => {
		setSelectedId(id);
		markThreadRead(id);
	};
	const handleSend = () => {
		if (!activeThread || !draft.trim()) return;
		try {
			sendThreadMessage(activeThread.id, draft.trim(), "guest");
			setDraft("");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
				children: "Повідомлення та сповіщення"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-neutral-600",
				children: "Спілкування з власниками житла та оновлення щодо ваших бронювань."
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "inline-flex rounded-xl border border-neutral-200/80 bg-white/75 p-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setTab("chats"),
					className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all", tab === "chats" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "size-4" }),
						" Чати (",
						myThreads.length,
						")"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setTab("notifications"),
					className: cn("inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-all", tab === "notifications" ? "bg-neutral-950 text-white" : "text-neutral-600 hover:text-neutral-950"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }),
						" Сповіщення",
						unreadNotifs > 0 ? ` (${unreadNotifs})` : ""
					]
				})]
			})]
		}), tab === "notifications" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationsView, { role: "traveler" }) : myThreads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass-sheet rounded-3xl p-10 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto grid size-12 place-items-center rounded-2xl bg-[#0F4C45]/10 text-[#0F4C45]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "size-6" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 font-display text-lg font-semibold text-neutral-950",
					children: "Діалогів поки немає"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mx-auto mt-1.5 max-w-md text-sm text-neutral-600",
					children: "Коли ви напишете власнику зі сторінки об'єкта або бронювання, переписка з'явиться тут."
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 overflow-hidden rounded-3xl border border-white/80 bg-white/85 shadow-xs backdrop-blur-md md:grid-cols-[280px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "divide-y divide-neutral-200/70 border-b border-neutral-200/70 md:border-r md:border-b-0",
				children: myThreads.map((t) => {
					const listing = app.listings.find((l) => l.id === t.listingId);
					const last = t.messages.at(-1);
					const selected = activeThread?.id === t.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => handleSelectThread(t.id),
						className: cn("w-full p-4 text-left transition-colors", selected ? "bg-[#0F4C45]/8" : "hover:bg-neutral-50"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-semibold text-neutral-950",
								children: listing?.title ?? "Об'єкт"
							}), t.unread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "size-2 shrink-0 rounded-full bg-[#0F4C45]",
								"aria-label": "Нове"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 truncate text-xs text-neutral-500",
							children: last?.text ?? "Немає повідомлень"
						})]
					}, t.id);
				})
			}), activeThread && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-[380px] flex-col",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-b border-neutral-200/70 px-5 py-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-sm font-semibold text-neutral-950",
							children: app.listings.find((l) => l.id === activeThread.listingId)?.title ?? "Діалог"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 space-y-3 overflow-y-auto p-5",
						children: activeThread.messages.map((m, idx) => {
							const mine = m.from === "guest";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("flex", mine ? "justify-end" : "justify-start"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed", mine ? "bg-[#0F4C45] text-white" : "border border-neutral-200 bg-neutral-50 text-neutral-900"),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: m.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("mt-1 text-[10px]", mine ? "text-white/70" : "text-neutral-400"),
										children: m.at?.slice(0, 16).replace("T", " ")
									})]
								})
							}, `${m.at}-${idx}`);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2 border-t border-neutral-200/70 p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: draft,
							onChange: (e) => setDraft(e.target.value),
							onKeyDown: (e) => {
								if (e.key === "Enter" && !e.shiftKey) {
									e.preventDefault();
									handleSend();
								}
							},
							placeholder: "Напишіть повідомлення власнику…",
							className: "h-11 rounded-xl bg-white"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							onClick: handleSend,
							disabled: !draft.trim(),
							className: "h-11 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-4" })
						})]
					})
				]
			})]
		})]
	});
}
function TravelerMessagesPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerInboxView, { initialTab: "chats" });
}
function TravelerNotificationsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerInboxView, { initialTab: "notifications" });
}
function TravelerProfilePage() {
	const app = useApp();
	const session = useAuthSession();
	const navigate = useNavigate();
	const me = currentUser(app);
	const [name, setName] = (0, import_react.useState)(me?.name ?? session.displayName ?? "");
	const [phone, setPhone] = (0, import_react.useState)(me?.phone ?? "");
	const [city, setCity] = (0, import_react.useState)(me?.city ?? "");
	const [about, setAbout] = (0, import_react.useState)(me?.about ?? "");
	const [supportSubject, setSupportSubject] = (0, import_react.useState)("");
	const [supportMessage, setSupportMessage] = (0, import_react.useState)("");
	const [supportOpen, setSupportOpen] = (0, import_react.useState)(false);
	const [ticketReplies, setTicketReplies] = (0, import_react.useState)({});
	(0, import_react.useEffect)(() => {
		if (!me) return;
		setName(me.name ?? "");
		setPhone(me.phone ?? "");
		setCity(me.city ?? "");
		setAbout(me.about ?? "");
	}, [
		me?.id,
		me?.name,
		me?.phone,
		me?.city,
		me?.about
	]);
	const isHost = Boolean(session.canHost || session.accountRole === "host" || me?.canHost || me?.role === "host");
	const myTickets = (0, import_react.useMemo)(() => {
		if (!me) return [];
		return app.tickets.filter((t) => !isSettlementClaimTicket(t) && (t.userId === me.id || me.uid && t.userUid === me.uid)).sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
	}, [app.tickets, me]);
	const handleSave = (e) => {
		e.preventDefault();
		if (!me) return;
		if (!name.trim()) {
			toast.error("Вкажіть ім'я");
			return;
		}
		try {
			updateProfile(me.id, {
				name: name.trim(),
				phone: phone.trim(),
				city: city.trim(),
				about: about.trim()
			});
			toast.success("Профіль збережено");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося зберегти профіль");
		}
	};
	const handleSendSupport = (e) => {
		e.preventDefault();
		if (!supportSubject.trim() || !supportMessage.trim()) {
			toast.error("Заповніть тему та текст звернення");
			return;
		}
		try {
			createTicket("traveler", supportSubject.trim(), supportMessage.trim());
			setSupportSubject("");
			setSupportMessage("");
			setSupportOpen(false);
			toast.success("Звернення надіслано до підтримки ROVVELA");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати звернення");
		}
	};
	const { t } = useI18n();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-end justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl",
					children: t("traveler.profile.title")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-neutral-600",
					children: t("traveler.profile.subtitle")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PushNotificationsCard, { allowTestNotification: session.isAdmin }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-[1.35fr_1fr]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSave,
					className: "space-y-5 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 border-b border-neutral-200/70 pb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-semibold text-neutral-950",
								children: "Особисті дані"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-neutral-500",
								children: me?.email ?? session.email
							})] }), session.emailVerified && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 text-xs font-medium text-emerald-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }), " Email підтверджено"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-4 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-1.5 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-neutral-800",
									children: "Ім'я та прізвище"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: name,
									onChange: (e) => setName(e.target.value),
									placeholder: "Ваше ім'я",
									className: "h-11 rounded-xl bg-white"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "space-y-1.5 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-neutral-800",
									children: "Телефон"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: phone,
									onChange: (e) => setPhone(e.target.value),
									placeholder: "+380 ...",
									className: "h-11 rounded-xl bg-white"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1.5 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-neutral-800",
								children: "Місто"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: city,
								onChange: (e) => setCity(e.target.value),
								placeholder: "Київ, Львів, Одеса…",
								className: "h-11 rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1.5 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-neutral-800",
								children: "Про себе"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
								value: about,
								onChange: (e) => setAbout(e.target.value),
								rows: 3,
								placeholder: "Коротко про вас для власників житла",
								className: "rounded-xl bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-11 rounded-xl bg-[#0F4C45] px-6 font-semibold text-white hover:bg-[#0B3B35]",
							children: "Зберегти зміни"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]",
									children: isHost || session.isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "font-display text-base font-semibold text-neutral-950",
											children: isHost || session.isAdmin ? "Кабінет власника" : "Здавати житло на ROVVELA"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-sm text-neutral-600",
											children: isHost || session.isAdmin ? "Керуйте об'єктами, календарем доступності, запитами гостей та комісіями." : "Підключіть кабінет власника до вашого поточного акаунта без створення нового профілю."
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "button",
											onClick: () => {
												if (isHost || session.isAdmin) {
													if (isHost && !session.isAdmin) setRole("host");
													navigate({ to: "/host" });
													return;
												}
												try {
													activateHostCapability();
													toast.success("Кабінет власника підключено до вашого акаунта");
													navigate({ to: "/host" });
												} catch (err) {
													toast.error(err instanceof Error ? err.message : "Не вдалося підключити кабінет власника");
												}
											},
											className: "mt-4 h-10 rounded-xl bg-[#0F4C45] px-4 text-white hover:bg-[#0B3B35]",
											children: isHost || session.isAdmin ? "Відкрити кабінет власника" : "Стати власником"
										})
									]
								})]
							})
						}),
						session.isAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-xs",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mt-0.5 size-5 shrink-0 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-base font-semibold",
										children: "ROVVELA CONTROL"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm text-slate-300",
										children: "Модерація об'єктів, користувачі, бронювання, комісії та налаштування."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										onClick: () => {
											setRole("admin");
											navigate({ to: "/control" });
										},
										className: "mt-4 h-10 rounded-xl bg-white px-4 font-semibold text-slate-950 hover:bg-slate-100",
										children: "Відкрити адмін-панель"
									})
								] })]
							})
						}),
						!session.isAdmin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "traveler-support-card",
							className: "rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
										className: "font-display text-sm font-semibold text-neutral-950",
										children: ["Підтримка ", myTickets.length > 0 ? `(${myTickets.length})` : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										type: "button",
										variant: "ghost",
										size: "sm",
										onClick: () => setSupportOpen((v) => !v),
										children: supportOpen ? "Сховати" : "Написати"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-xs text-neutral-600",
									children: [
										"E-mail:",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: `mailto:${app.settings.operatorContactEmail?.trim() || app.settings.supportEmail?.trim() || SITE_EMAILS.support}`,
											"data-testid": "traveler-support-email-link",
											className: "inline-flex items-center gap-1 font-medium text-[#0F4C45] hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "size-3" }), app.settings.operatorContactEmail?.trim() || app.settings.supportEmail?.trim() || SITE_EMAILS.support]
										})
									]
								}),
								supportOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleSendSupport,
									className: "mt-3 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: supportSubject,
											onChange: (e) => setSupportSubject(e.target.value),
											placeholder: "Тема звернення",
											className: "h-10 rounded-xl bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
											value: supportMessage,
											onChange: (e) => setSupportMessage(e.target.value),
											rows: 3,
											placeholder: "Опишіть питання…",
											className: "rounded-xl bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											type: "submit",
											size: "sm",
											className: "h-10 rounded-xl bg-neutral-950 text-white",
											children: "Надіслати"
										})
									]
								}),
								myTickets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4 space-y-3 border-t border-neutral-200/70 pt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-neutral-500",
										children: "Мої звернення"
									}), myTickets.slice(0, 5).map((ticket) => {
										const statusLabel = ticket.status === "open" ? "Відкрито" : ticket.status === "in_progress" ? "У роботі" : "Вирішено";
										const replyDraft = ticketReplies[ticket.id] ?? "";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2 rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "truncate text-xs font-semibold text-neutral-900",
														children: ticket.subject
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: cn("shrink-0 text-[11px] font-medium", ticket.status === "resolved" ? "text-emerald-700" : ticket.status === "in_progress" ? "text-amber-700" : "text-slate-600"),
														children: statusLabel
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "space-y-1.5 text-xs",
													children: ticket.messages.slice(-3).map((m, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: cn("rounded-xl px-2.5 py-1.5 leading-relaxed", m.from === "support" ? "bg-[#0F4C45]/10 text-neutral-900" : "bg-white text-neutral-700"),
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold",
															children: m.from === "support" ? "Підтримка: " : "Ви: "
														}), m.text]
													}, `${m.at}-${idx}`))
												}),
												ticket.status !== "resolved" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex gap-1.5 pt-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
														value: replyDraft,
														onChange: (e) => setTicketReplies((prev) => ({
															...prev,
															[ticket.id]: e.target.value
														})),
														placeholder: "Додати відповідь…",
														className: "h-9 rounded-lg bg-white text-xs"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														type: "button",
														size: "sm",
														disabled: !replyDraft.trim(),
														onClick: () => {
															try {
																replyUserTicket(ticket.id, replyDraft.trim());
																setTicketReplies((prev) => ({
																	...prev,
																	[ticket.id]: ""
																}));
																toast.success("Повідомлення додано до звернення");
															} catch (err) {
																toast.error(err instanceof Error ? err.message : "Не вдалося надіслати відповідь");
															}
														},
														className: "h-9 rounded-lg bg-[#0F4C45] px-3 text-xs text-white hover:bg-[#0B3B35]",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-3.5" })
													})]
												})
											]
										}, ticket.id);
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-4 border-t border-neutral-200/70 pt-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										onClick: () => {
											logoutAccount().then(() => {
												toast.success("Ви вийшли з акаунта");
												navigate({
													to: "/",
													search: {}
												});
											});
										},
										className: "h-10 w-full justify-center rounded-xl border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), " Вийти з акаунта"]
									})
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xs backdrop-blur-md",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								"data-testid": "admin-profile-logout-btn",
								onClick: () => {
									logoutAccount().then(() => {
										toast.success("Ви вийшли з акаунта");
										navigate({
											to: "/",
											search: {}
										});
									});
								},
								className: "h-10 w-full justify-center rounded-xl border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), " Вийти з акаунта"]
							})
						})
					]
				})]
			})
		]
	});
}
function TravelerHistoryPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerBookingsPage, {});
}
function TravelerPaymentsPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerBookingsPage, {});
}
function TravelerSecurityPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerProfilePage, {});
}
function TravelerSupportPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerProfilePage, {});
}
//#endregion
export { TravelerHistoryPage, TravelerMessagesPage, TravelerNotificationsPage, TravelerPaymentsPage, TravelerProfilePage, TravelerSecurityPage, TravelerSupportPage };
