import { i as __toESM } from "../_runtime.mjs";
import { P as fmtDateTime } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { F as getCurrentHostAgreementVersion, I as getLegalDocList, J as interpolateOperatorRequisites, _n as useApp, dn as updateLegalDocument, t as Button } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as useParams } from "../_libs/tanstack__react-router4.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react2.mjs";
import { t as CircleCheck } from "../_libs/lucide-react23.mjs";
import { n as ClipboardCheck, t as Scale } from "../_libs/lucide-react26.mjs";
import { t as FileText } from "../_libs/lucide-react36.mjs";
import { t as History } from "../_libs/lucide-react38.mjs";
import { t as TriangleAlert } from "../_libs/lucide-react70.mjs";
import { n as Empty, o as PageHeader, r as Field, s as Panel } from "./primitives-Cs6QUE0z.mjs";
import { t as Card } from "./card-Cm-Grhdp.mjs";
import { a as TravelShell } from "./TravelShell-ptAYarUg.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/LegalPages-BD8gqRKF.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CATEGORY_TITLES = {
	general: "Загальні умови платформи та правила спільноти",
	privacy: "Конфіденційність, персональні дані, Cookies та GDPR",
	bookings: "Бронювання, скасування та повернення коштів",
	finance: "Комісія, угода власника, спори та відповідальність"
};
var AUDIENCE_LABELS = {
	all: "Усі користувачі",
	traveler: "Мандрівники",
	host: "Власники об'єктів"
};
var CONSENT_TYPE_LABELS = {
	mandatory_registration: "Реєстрація (обов'язкова)",
	mandatory_host: "Угода власника (обов'язкова)",
	mandatory_update: "Оновлення умов (обов'язкова)",
	optional_marketing: "Маркетинг (опціональна)"
};
function LegalIndexPage() {
	const app = useApp();
	const docs = getLegalDocList(app.legalDocs);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelShell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Юридичні документи ROVVELA",
				description: `Пакет із ${docs.length} правил, політик конфіденційності та умов співпраці платформи ROVVELA.`
			}),
			docs.some((d) => d.requiresLawyerReview) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "legal-draft-notice",
				className: "flex items-start gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-4 shrink-0 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-semibold",
					children: "Проєкти документів — підготовлено до перевірки українським юристом"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-amber-900/90",
					children: "Поточні тексти відображають фактичну модель роботи платформи ROVVELA (прямі розрахунки між гостем та власником, комісія з власників, синхронізація iCal) і позначені як проєкти до фінальної юридичної верифікації юристом в Україні."
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-6",
				children: [
					"general",
					"privacy",
					"bookings",
					"finance"
				].map((cat) => {
					const items = docs.filter((d) => d.category === cat);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "flex items-center gap-2 text-base font-semibold",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scale, { className: "size-4 text-primary" }),
								" ",
								CATEGORY_TITLES[cat]
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: items.map((docItem) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/legal/$slug",
								params: { slug: docItem.slug },
								className: "glass-card group rounded-2xl p-4 transition-all hover:border-primary/40 hover:bg-white/85",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
											className: "flex items-center gap-2 font-medium group-hover:text-primary",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-4 shrink-0 text-muted-foreground" }), docItem.title]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "shrink-0 rounded-full bg-secondary px-2 py-0.5 font-mono text-[11px]",
											children: ["v", docItem.version]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-xs leading-relaxed text-muted-foreground",
										children: docItem.summary
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"Оновлено: ",
											fmtDateTime(docItem.updatedAt),
											docItem.effectiveDate ? ` · Чинний з ${docItem.effectiveDate}` : ""
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: AUDIENCE_LABELS[docItem.audience ?? "all"] })]
									})
								]
							}, docItem.slug))
						})]
					}, cat);
				})
			})
		]
	}) });
}
function LegalDocPage() {
	const { slug } = useParams({ from: "/legal/$slug" });
	const app = useApp();
	const docs = getLegalDocList(app.legalDocs);
	const current = docs.find((d) => d.slug === slug) ?? docs[0];
	const renderedContent = current ? interpolateOperatorRequisites(current.content, app.settings) : "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelShell, {
		wide: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/legal",
				className: "inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }),
					" Усі юридичні документи (",
					docs.length,
					")"
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground",
						children: [
							"Документи платформи (",
							docs.length,
							")"
						]
					}), docs.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/legal/$slug",
						params: { slug: item.slug },
						className: `block rounded-lg px-3 py-2 text-sm transition-colors ${item.slug === current?.slug ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`,
						children: item.title
					}, item.slug))]
				}), current && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "glass-sheet space-y-5 rounded-2xl border-0 p-6 sm:p-8",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-3 border-b pb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-2xl font-semibold",
									children: current.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-muted-foreground",
									children: current.summary
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 flex flex-wrap gap-2 text-[11px] text-muted-foreground",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded bg-secondary px-2 py-0.5",
											children: "Мова: Українська (UK)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "rounded bg-secondary px-2 py-0.5",
											children: ["Аудиторія: ", AUDIENCE_LABELS[current.audience ?? "all"]]
										}),
										current.effectiveDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "rounded bg-secondary px-2 py-0.5",
											children: ["Дата набуття чинності: ", current.effectiveDate]
										})
									]
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-right text-xs text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-mono font-medium text-foreground",
									children: ["Версія ", current.version]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5",
									children: ["Оновлено: ", fmtDateTime(current.updatedAt)]
								})]
							})]
						}),
						current.requiresLawyerReview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "legal-doc-draft-banner",
							className: "flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-4 shrink-0 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Проєкт документа:" }), " підготовлено до перевірки українським юристом перед фінальним затвердженням."] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "whitespace-pre-line text-sm leading-7 text-foreground/90",
							children: renderedContent
						})
					]
				})]
			})]
		})
	});
}
function ControlLegalPage() {
	const app = useApp();
	const docs = getLegalDocList(app.legalDocs);
	const [tab, setTab] = (0, import_react.useState)("editor");
	const [selectedSlug, setSelectedSlug] = (0, import_react.useState)(docs[0]?.slug ?? "terms");
	const selected = docs.find((d) => d.slug === selectedSlug) ?? docs[0];
	const [title, setTitle] = (0, import_react.useState)(selected?.title ?? "");
	const [summary, setSummary] = (0, import_react.useState)(selected?.summary ?? "");
	const [version, setVersion] = (0, import_react.useState)(selected?.version ?? "2.0");
	const [effectiveDate, setEffectiveDate] = (0, import_react.useState)(selected?.effectiveDate ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
	const [isMandatory, setIsMandatory] = (0, import_react.useState)(selected?.isMandatory !== false);
	const [requiresLawyerReview, setRequiresLawyerReview] = (0, import_react.useState)(selected?.requiresLawyerReview ?? true);
	const [notifyUsersOnUpdate, setNotifyUsersOnUpdate] = (0, import_react.useState)(false);
	const [content, setContent] = (0, import_react.useState)(selected?.content ?? "");
	(0, import_react.useEffect)(() => {
		if (!selected) return;
		setTitle(selected.title);
		setSummary(selected.summary);
		setVersion(selected.version);
		setEffectiveDate(selected.effectiveDate ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
		setIsMandatory(selected.isMandatory !== false);
		setRequiresLawyerReview(Boolean(selected.requiresLawyerReview));
		setNotifyUsersOnUpdate(false);
		setContent(selected.content);
	}, [selected]);
	const versions = app.legalDocVersions ?? [];
	const consents = app.legalConsents ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Юридичні документи та згоди",
			description: `Управління ${docs.length} документами ROVVELA, історією редакцій і журналом прийнятих користувачами згод.`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/control/settings",
						children: "Реквізити оператора"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/legal",
						children: "Публічна сторінка"
					})
				})]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 flex flex-wrap gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: tab === "editor" ? "default" : "outline",
					onClick: () => setTab("editor"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-4" }),
						" Редактор (",
						docs.length,
						")"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: tab === "history" ? "default" : "outline",
					onClick: () => setTab("history"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-4" }),
						" Історія редакцій (",
						versions.length,
						")"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: tab === "consents" ? "default" : "outline",
					onClick: () => setTab("consents"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "size-4" }),
						" Згоди користувачів (",
						consents.length,
						")"
					]
				})
			]
		}),
		tab === "editor" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: `Документи (${docs.length})`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-1",
					children: docs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedSlug(d.slug),
						className: `w-full rounded-lg px-3 py-2 text-left text-xs transition-colors ${d.slug === selectedSlug ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate",
							children: d.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 font-mono text-[10px] opacity-75",
							children: [
								"v",
								d.version,
								" · ",
								d.isMandatory !== false ? "Обов'язковий" : "Додатковий"
							]
						})]
					}, d.slug))
				})
			}), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: selected.title,
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/legal/$slug",
					params: { slug: selected.slug },
					className: "text-xs text-primary underline",
					children: "Відкрити як користувач"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "space-y-4",
					onSubmit: (e) => {
						e.preventDefault();
						try {
							updateLegalDocument(selected.slug, {
								title,
								summary,
								version,
								effectiveDate,
								isMandatory,
								requiresLawyerReview,
								notifyUsersOnUpdate,
								content
							});
							setNotifyUsersOnUpdate(false);
							toast.success(`Документ «${title}» (v${version}) збережено та зафіксовано в історії`);
						} catch (err) {
							toast.error(err instanceof Error ? err.message : "Не вдалося зберегти документ");
						}
					},
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-[1fr_9rem_10rem]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Назва документа",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										required: true,
										className: "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20",
										value: title,
										onChange: (e) => setTitle(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Версія",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										required: true,
										className: "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20",
										value: version,
										onChange: (e) => setVersion(e.target.value),
										placeholder: "2.1"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Дата чинності",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										required: true,
										className: "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20",
										value: effectiveDate,
										onChange: (e) => setEffectiveDate(e.target.value)
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Короткий опис",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								required: true,
								className: "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20",
								value: summary,
								onChange: (e) => setSummary(e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Текст документа (підтримуються автопідстановки реквізитів оператора з Налаштувань)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								required: true,
								rows: 14,
								className: `h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20 h-auto py-3 font-sans leading-relaxed`,
								value: content,
								onChange: (e) => setContent(e.target.value)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex cursor-pointer items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: isMandatory,
										onChange: (e) => setIsMandatory(e.target.checked),
										className: "size-4 accent-primary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Обов'язковий документ платформи" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex cursor-pointer items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: requiresLawyerReview,
										onChange: (e) => setRequiresLawyerReview(e.target.checked),
										className: "size-4 accent-primary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Позначка проєкту (очікує перевірки українським юристом)" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex cursor-pointer items-center gap-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: notifyUsersOnUpdate,
										onChange: (e) => setNotifyUsersOnUpdate(e.target.checked),
										className: "size-4 accent-primary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Надіслати сповіщення активним користувачам про оновлення цієї редакції" })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: [
									"Останнє оновлення: ",
									fmtDateTime(selected.updatedAt),
									" (",
									selected.updatedBy,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }), " Зберегти нову редакцію"]
							})]
						})
					]
				})
			})]
		}),
		tab === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
			title: `Історія опублікованих редакцій (${versions.length})`,
			children: versions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
				title: "Історія редакцій порожня",
				text: "Після збереження будь-якого документа в редакторі тут автоматично з'явиться незмінний знімок версії."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y text-sm",
				children: versions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-medium",
						children: [
							v.title,
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ml-1 rounded bg-secondary px-1.5 py-0.5 font-mono text-xs",
								children: ["v", v.version]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [
							"Чинний з ",
							v.effectiveDate,
							" · Опублікував(ла): ",
							v.publishedBy
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: fmtDateTime(v.publishedAt)
					})]
				}, v.id))
			})
		}),
		tab === "consents" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: `Прийняті «Умови співпраці власника з ROVVELA» (актуальна версія v${getCurrentHostAgreementVersion(app)})`,
				children: (() => {
					const currentHostVer = getCurrentHostAgreementVersion(app);
					const hostUsers = app.users.filter((u) => u.role === "host" || Boolean(u.hostTermsVersion) || app.listings.some((l) => l.hostId === u.id || u.uid && l.hostUid === u.uid));
					if (hostUsers.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "Власників поки не зареєстровано."
					});
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y text-sm",
						children: hostUsers.map((h) => {
							const isCurrent = h.hostTermsVersion === currentHostVer;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 py-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-medium",
									children: [
										h.name,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-normal text-muted-foreground",
											children: [
												"(",
												h.email,
												")"
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: h.hostTermsVersion ? `Прийнято версію v${h.hostTermsVersion}${h.hostTermsAcceptedAt ? ` · ${fmtDateTime(h.hostTermsAcceptedAt)}` : ""}` : "Угоду співпраці власника ще не прийнято"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `rounded-full px-2.5 py-0.5 text-xs font-medium ${isCurrent ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-200"}`,
									children: isCurrent ? `Актуальна (v${currentHostVer})` : h.hostTermsVersion ? "Потребує повторного прийняття" : "Не прийнято"
								})]
							}, h.id);
						})
					});
				})()
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Panel, {
				title: `Журнал згод користувачів (${consents.length})`,
				children: consents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
					title: "Записів згод ще немає",
					text: "Згоди фіксуються автоматично під час реєстрації, прийняття угоди власника та зміни маркетингових налаштувань."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y text-sm",
					children: consents.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-medium",
							children: [
								c.userName || c.userEmail || c.userId,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-normal text-muted-foreground",
									children: [
										"(",
										c.userEmail || c.userId,
										")"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								c.documentTitle,
								" · v",
								c.documentVersion,
								" ·",
								" ",
								CONSENT_TYPE_LABELS[c.consentType],
								" ·",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: c.accepted ? "text-emerald-600" : "text-muted-foreground",
									children: c.accepted ? "Прийнято" : "Відкликано / Ні"
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted-foreground",
							children: fmtDateTime(c.acceptedAt)
						})]
					}, c.id))
				})
			})]
		})
	] });
}
//#endregion
export { ControlLegalPage, LegalDocPage, LegalIndexPage };
