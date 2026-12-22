import { i as __toESM } from "../_runtime.mjs";
import { p as SITE_EMAILS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { St as photo_terrace_1797012158998_default, _ as cn, _t as photo_guesthouse_1797012145834_default, bt as photo_rvpark_1797012159113_default, dt as photo_apartment_1797012146191_default, ft as photo_camping_1797012146543_default, gt as photo_glamping_1797012146415_default, ht as photo_firepit_1797012159798_default, mt as photo_cottage_1797012145716_default, pt as photo_caravan_1797012158224_default, t as Button, vt as photo_house_1797012145723_default, xt as photo_tent_1797012147049_default, yt as photo_motorhome_1797012157500_default } from "./store-Dq-N5U6i.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-B6J5b4iM~AdminAnalyticsAndPeople-fl6Mjr7F~AdminInven~mgd7gh88+[...].mjs";
import { t as ArrowRight } from "../_libs/lucide-react3.mjs";
import { n as ArrowUpRight, t as HeartHandshake } from "../_libs/lucide-react4.mjs";
import { t as Compass } from "../_libs/lucide-react29.mjs";
import { t as House } from "../_libs/lucide-react39.mjs";
import { t as Map } from "../_libs/lucide-react51.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react67.mjs";
import { t as Sparkles } from "../_libs/lucide-react68.mjs";
import { a as Logo } from "./primitives-Cs6QUE0z.mjs";
import { t as RoleMenu } from "./role-menu-jHlTXy3k.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/AboutPage-B6J5b4iM.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var about_hero_carpathians_1797026087617_default = "/assets/about_hero_carpathians_1797026087617-6CNajE7E.jpg";
var about_what_is_rovela_1797026089274_default = "/assets/about_what_is_rovela_1797026089274-D12-Q0eB.jpg";
var about_ukraine_lakes_1797026089096_default = "/assets/about_ukraine_lakes_1797026089096-CERDyFKW.jpg";
var about_ukraine_village_1797026087561_default = "/assets/about_ukraine_village_1797026087561-DkEoU6UA.jpg";
var about_host_retreat_1797026088163_default = "/assets/about_host_retreat_1797026088163-Bu4RGV20.jpg";
var about_finale_sunset_1797026088235_default = "/assets/about_finale_sunset_1797026088235-Ba2LZbLX.jpg";
var ABOUT_CATEGORIES = [
	{
		id: "cottages",
		catParam: "cottage",
		title: "Будинки та котеджі",
		description: "Дерев'яні шале в горах і затишні котеджі для відпочинку з родиною чи друзями.",
		image: photo_cottage_1797012145716_default,
		alt: "Дерев'яний котедж серед карпатського лісу"
	},
	{
		id: "apartments",
		catParam: "apartment",
		title: "Квартири та апартаменти",
		description: "Стильні міські простори в історичних центрах і тихих кварталах України.",
		image: photo_apartment_1797012146191_default,
		alt: "Світлі сучасні апартаменти для міських подорожей"
	},
	{
		id: "guesthouses",
		catParam: "guesthouse",
		title: "Садиби та гостьові будинки",
		description: "Щира українська гостинність, домашній затишок і справжня атмосфера регіону.",
		image: photo_guesthouse_1797012145834_default,
		alt: "Затишна садиба та гостьовий будинок з подвір'ям"
	},
	{
		id: "glamping",
		catParam: "glamping",
		title: "Глемпінги та кемпінги",
		description: "Комфорт сучасного житла посеред лісів, полонин та під зоряним небом.",
		image: photo_glamping_1797012146415_default,
		alt: "Глемпінг-купол на природі на заході сонця"
	},
	{
		id: "tents",
		catParam: "tent",
		title: "Наметові місця",
		description: "Перевірені природні галявини біля річок, озер і гірських маршрутів.",
		image: photo_tent_1797012147049_default,
		alt: "Намет на зеленій гірській галявині зранку"
	},
	{
		id: "motorhomes",
		catParam: "motorhome",
		title: "Автодоми та кемпери",
		description: "Свобода руху без прив'язки до одного місця — відкривай нові горизонти щодня.",
		image: photo_motorhome_1797012157500_default,
		alt: "Сучасний автодім на мальовничій дорозі"
	},
	{
		id: "caravans",
		catParam: "caravan",
		title: "Каравани та причепи",
		description: "Затишні мобільні простори біля води або в дорозі для незабутньої мандрівки.",
		image: photo_caravan_1797012158224_default,
		alt: "Караван-причіп для сімейної подорожі біля озера"
	},
	{
		id: "rvparks",
		catParam: "rvpark",
		title: "Паркування для автодомів",
		description: "Облаштовані стоянки з електрикою, водою та зручним заїздом уздовж маршрутів.",
		image: photo_rvpark_1797012159113_default,
		alt: "Облаштований майданчик для паркування автодомів"
	}
];
function Reveal({ children, className, delayMs = 0 }) {
	const ref = (0, import_react.useRef)(null);
	const [visible, setVisible] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		const el = ref.current;
		if (!el || typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
		if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
		if (el.getBoundingClientRect().top > window.innerHeight * .95) setVisible(false);
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				setVisible(true);
				observer.disconnect();
			}
		}, {
			threshold: .12,
			rootMargin: "0px 0px -40px 0px"
		});
		observer.observe(el);
		return () => observer.disconnect();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref,
		style: { transitionDelay: `${delayMs}ms` },
		className: cn("transition-all duration-700 ease-out will-change-[opacity,transform]", visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0", className),
		children
	});
}
function AboutPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-background text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "glass-nav sticky top-0 z-30 border-b",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "TRAVEL" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							"aria-label": "Розділи сторінки Про нас",
							className: "hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#what-is-rovela",
									className: "transition-colors hover:text-foreground",
									children: "Про платформу"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#travel-world",
									className: "transition-colors hover:text-foreground",
									children: "Формати відпочинку"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#discover-ukraine",
									className: "transition-colors hover:text-foreground",
									children: "Відкрий Україну"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#for-hosts",
									className: "transition-colors hover:text-foreground",
									children: "Для власників"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: "#mission",
									className: "transition-colors hover:text-foreground",
									children: "Місія"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								asChild: true,
								variant: "outline",
								size: "sm",
								className: "h-9 rounded-lg px-3.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "До карти" })]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoleMenu, { compact: true })]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "relative flex min-h-[84dvh] items-end overflow-hidden bg-ink",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: about_hero_carpathians_1797026087617_default,
							alt: "Дерев'яний будинок серед туманних схилів українських Карпат на світанку",
							referrerPolicy: "no-referrer",
							className: "absolute inset-0 size-full object-cover object-center"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": true,
							className: "absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/45 to-ink/25"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": true,
							className: "absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/25 to-transparent"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 pt-28 sm:px-6 sm:pb-24 lg:px-8",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-3xl animate-rise",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold uppercase tracking-[0.22em] text-ember",
										children: "ROVVELA · Україна"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "mt-4 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-ink-foreground sm:text-5xl lg:text-6xl",
										children: "ROVVELA — відкривай Україну по-новому"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-5 max-w-2xl text-base leading-relaxed text-ink-foreground/85 sm:text-lg lg:text-xl",
										children: "Знаходь особливі місця, відкривай нові маршрути та подорожуй по-своєму"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-8 flex flex-wrap items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											asChild: true,
											size: "lg",
											className: "h-12 rounded-lg bg-ember px-6 text-sm font-semibold text-ember-foreground hover:bg-ember/90 sm:text-base",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: "/",
												children: ["Знайти місце для відпочинку", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											asChild: true,
											size: "lg",
											variant: "outline",
											className: "h-12 rounded-lg border-ink-foreground/30 bg-ink/40 px-6 text-sm font-semibold text-ink-foreground backdrop-blur-md hover:bg-ink/60 hover:text-ink-foreground sm:text-base",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/host",
												children: "Стати господарем"
											})
										})]
									})
								]
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "what-is-rovela",
					className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid items-center gap-12 lg:grid-cols-12 lg:gap-16",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Reveal, {
							className: "lg:col-span-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold uppercase tracking-[0.2em] text-primary",
									children: "Що таке ROVVELA"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl",
									children: "Більше, ніж просто місце для ночівлі"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-6 space-y-4 text-base leading-relaxed text-muted-foreground sm:text-[17px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "ROVVELA — це сучасна платформа подорожей, яка об'єднує людей та особливі місця для відпочинку." }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Тут можна знайти затишні будинки в горах, стильні квартири у містах, садиби біля озер, глемпінги на природі, кемпінги та місця для подорожей на автодомі." }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Ми допомагаємо відкривати не лише популярні напрямки, а й тихі, справжні та маловідомі куточки країни, де відчувається атмосфера справжньої подорожі." }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "ROVVELA створена для тих, хто цінує свободу вибору, живі враження та комфортний пошук житла без зайвої складності." })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-2xl font-semibold text-foreground sm:text-3xl",
											children: "8+"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-muted-foreground sm:text-sm",
											children: "форматів відпочинку"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-2xl font-semibold text-foreground sm:text-3xl",
											children: "29 тис.+"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-muted-foreground sm:text-sm",
											children: "населених пунктів на карті"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-2xl font-semibold text-foreground sm:text-3xl",
											children: "24/7"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-muted-foreground sm:text-sm",
											children: "онлайн-пошук по всій країні"
										})] })
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reveal, {
							className: "lg:col-span-6",
							delayMs: 100,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative overflow-hidden rounded-xl bg-secondary shadow-card",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: about_what_is_rovela_1797026089274_default,
									alt: "Ранкова кава на дерев'яній терасі з краєвидом на карпатські хребти",
									loading: "lazy",
									referrerPolicy: "no-referrer",
									className: "aspect-[4/3] w-full object-cover"
								})
							})
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "travel-world",
					className: "border-y border-border/70 bg-secondary/45 py-20 sm:py-28",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Reveal, {
							className: "flex flex-col justify-between gap-4 sm:flex-row sm:items-end",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-2xl",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold uppercase tracking-[0.2em] text-primary",
										children: "Світ подорожей ROVVELA"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl",
										children: "Кожен маршрут має свій формат відпочинку"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-3 text-base text-muted-foreground",
										children: "Обирайте те, що близьке саме вам сьогодні — від затишного котеджу в горах до свободи подорожі на автодомі."
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								asChild: true,
								variant: "outline",
								className: "w-fit rounded-lg",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/",
									children: ["Дивитися всі локації", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "size-4" })]
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4",
							children: ABOUT_CATEGORIES.map((category, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reveal, {
								delayMs: Math.min(idx * 50, 250),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/",
									search: { cat: category.catParam },
									"data-testid": `about-category-${category.catParam}`,
									className: "group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-float",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "relative aspect-[4/3] overflow-hidden bg-secondary",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: category.image,
											alt: category.alt,
											loading: "lazy",
											referrerPolicy: "no-referrer",
											className: "size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-1 flex-col p-5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "font-display text-lg font-semibold leading-snug text-foreground",
												children: category.title
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-sm leading-relaxed text-muted-foreground",
											children: category.description
										})]
									})]
								})
							}, category.id))
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "discover-ukraine",
					className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid items-center gap-12 lg:grid-cols-12 lg:gap-14",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Reveal, {
							className: "lg:col-span-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold uppercase tracking-[0.2em] text-primary",
									children: "Відкрий Україну"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl",
									children: "Відкривай Україну разом із ROVVELA"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-5 text-base leading-relaxed text-muted-foreground sm:text-[17px]",
									children: "Від карпатських гір і лісових озер до старовинних міст, затишних сіл та морського узбережжя — Україна сповнена дивовижних місць, які варто побачити на власні очі."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-base leading-relaxed text-muted-foreground sm:text-[17px]",
									children: "Інтерактивна карта ROVVELA допомагає легко знаходити як відомі туристичні напрямки, так і невеликі населені пункти, відкриваючи нові маршрути та несподівані локації для відпочинку."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-7 space-y-3 border-t border-border pt-6 text-sm text-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "size-4 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Пошук за всіма областями, громадами, містами, селами й курортами" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Map, { className: "size-4 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Зручний радіус пошуку поруч із обраною точкою на карті" })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-8",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										asChild: true,
										size: "lg",
										className: "h-12 rounded-lg px-6 text-sm font-semibold",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: "/",
											children: ["Дослідити Україну", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
										})
									})
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reveal, {
							className: "lg:col-span-7",
							delayMs: 100,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-3.5 sm:gap-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-12 overflow-hidden rounded-xl bg-secondary shadow-card sm:col-span-7",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: about_ukraine_lakes_1797026089096_default,
											alt: "Ранкове смарагдове озеро та дерев'яний пірс в Україні",
											loading: "lazy",
											referrerPolicy: "no-referrer",
											className: "aspect-[16/10] size-full object-cover"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-12 overflow-hidden rounded-xl bg-secondary shadow-card sm:col-span-5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: about_ukraine_village_1797026087561_default,
											alt: "Сонячне карпатське село серед зелених полонин",
											loading: "lazy",
											referrerPolicy: "no-referrer",
											className: "aspect-[4/3] size-full object-cover sm:aspect-auto"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-6 overflow-hidden rounded-xl bg-secondary shadow-card",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: photo_house_1797012145723_default,
											alt: "Затишний приватний будинок із садом для спокійного відпочинку",
											loading: "lazy",
											referrerPolicy: "no-referrer",
											className: "aspect-[4/3] size-full object-cover"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "col-span-6 overflow-hidden rounded-xl bg-secondary shadow-card",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: photo_camping_1797012146543_default,
											alt: "Лісовий кемпінг на березі води для відпочинку на природі",
											loading: "lazy",
											referrerPolicy: "no-referrer",
											className: "aspect-[4/3] size-full object-cover"
										})
									})
								]
							})
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "for-hosts",
					className: "bg-forest-deep text-ink-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid items-center gap-12 lg:grid-cols-12 lg:gap-16",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reveal, {
								className: "order-2 lg:order-1 lg:col-span-6",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-hidden rounded-xl bg-ink-soft shadow-float",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: about_host_retreat_1797026088163_default,
										alt: "Сучасний еко-будинок з теплою підсвіткою серед лісу ввечері",
										loading: "lazy",
										referrerPolicy: "no-referrer",
										className: "aspect-[4/3] w-full object-cover"
									})
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Reveal, {
								className: "order-1 lg:order-2 lg:col-span-6",
								delayMs: 100,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold uppercase tracking-[0.2em] text-ember",
										children: "Для власників житла · ROVVELA HOST"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-ink-foreground sm:text-4xl",
										children: "Маєш місце для відпочинку? Поділися ним зі світом"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-5 text-base leading-relaxed text-ink-foreground/80 sm:text-[17px]",
										children: "ROVVELA об'єднує власників будинків, квартир, садиб, глемпінгів, кемпінгів та майданчиків для автодомів із мандрівниками, які шукають справжні враження."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-4 text-base leading-relaxed text-ink-foreground/80 sm:text-[17px]",
										children: "У зручному кабінеті ROVVELA HOST легко додати оголошення, завантажити фотографії, налаштувати сезонні ціни й календар доступності та приймати бронювання напряму."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-7 grid gap-4 border-t border-ink-foreground/15 pt-6 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "mt-0.5 size-4 shrink-0 text-ember" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm text-ink-foreground/85",
												children: "Покрокове додавання об'єкта, фотографій та календаря доступності"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mt-0.5 size-4 shrink-0 text-ember" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm text-ink-foreground/85",
												children: "Прозорі умови, перевірка оголошень та зручний контроль бронювань"
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-8",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											asChild: true,
											size: "lg",
											className: "h-12 rounded-lg bg-ember px-6 text-sm font-semibold text-ember-foreground hover:bg-ember/90",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: "/host",
												children: ["Стати господарем", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
											})
										})
									})
								]
							})]
						})
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					id: "mission",
					className: "mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid items-center gap-12 lg:grid-cols-12 lg:gap-16",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Reveal, {
							className: "lg:col-span-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold uppercase tracking-[0.2em] text-primary",
									children: "Наша місія"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl",
									children: "Більше місць. Більше вражень. Більше подорожей"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-5 text-base leading-relaxed text-muted-foreground sm:text-[17px]",
									children: "Ми створюємо платформу, яка робить подорожі доступнішими, прозорішими та ближчими до людей. ROVVELA підтримує локальних господарів, розвиває культуру внутрішнього туризму та допомагає кожному знаходити місця, куди хочеться повертатися знову."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-8 grid gap-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-border bg-card p-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-5 text-primary" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "mt-3 font-display text-base font-semibold",
												children: "Справжня атмосфера"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 text-sm leading-relaxed text-muted-foreground",
												children: "Відкриваємо місця з характером — від тихих гірських садиб до сміливих форматів відпочинку на природі."
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-border bg-card p-5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeartHandshake, { className: "size-5 text-primary" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "mt-3 font-display text-base font-semibold",
												children: "Підтримка локальних громад"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1.5 text-sm leading-relaxed text-muted-foreground",
												children: "Допомагаємо мандрівникам і власникам із усіх куточків України знаходити одне одного безпосередньо."
											})
										]
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reveal, {
							className: "lg:col-span-6",
							delayMs: 100,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-12 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-8 overflow-hidden rounded-xl bg-secondary shadow-card",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: photo_terrace_1797012158998_default,
										alt: "Затишна дерев'яна тераса для відпочинку на свіжому повітрі",
										loading: "lazy",
										referrerPolicy: "no-referrer",
										className: "aspect-[4/5] size-full object-cover"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "col-span-4 flex flex-col justify-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "overflow-hidden rounded-xl bg-secondary shadow-card",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: photo_firepit_1797012159798_default,
											alt: "Вечірнє вогнище біля лісової садиби",
											loading: "lazy",
											referrerPolicy: "no-referrer",
											className: "aspect-[3/4] size-full object-cover"
										})
									})
								})]
							})
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "relative overflow-hidden bg-ink py-24 sm:py-32",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: about_finale_sunset_1797026088235_default,
							alt: "Золотий захід сонця над панорамою карпатського хребта в Україні",
							loading: "lazy",
							referrerPolicy: "no-referrer",
							className: "absolute inset-0 size-full object-cover object-center"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							"aria-hidden": true,
							className: "absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/60 to-ink/45"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Reveal, {
							className: "relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-3xl font-semibold leading-tight tracking-tight text-ink-foreground sm:text-5xl",
									children: "Твоя наступна подорож починається тут"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-foreground/85 sm:text-lg",
									children: "Обирай напрямок на інтерактивній карті України, відкривай нові локації та бронюй відпочинок у кілька кліків."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-9 flex flex-wrap items-center justify-center gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										asChild: true,
										size: "lg",
										className: "h-12 rounded-lg bg-ember px-7 text-sm font-semibold text-ember-foreground hover:bg-ember/90 sm:text-base",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: "/",
											children: ["Почати подорож", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										asChild: true,
										size: "lg",
										variant: "outline",
										className: "h-12 rounded-lg border-ink-foreground/30 bg-ink/40 px-6 text-sm font-semibold text-ink-foreground backdrop-blur-md hover:bg-ink/60 hover:text-ink-foreground sm:text-base",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: "/host",
											children: "Додати свій об'єкт"
										})
									})]
								})
							]
						})
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
				className: "border-t border-border bg-background",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:px-6 lg:px-8",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Logo, { sub: "TRAVEL" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "· Україна" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						"aria-label": "Навігація підвалу",
						className: "flex flex-wrap items-center gap-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/",
								className: "transition-colors hover:text-foreground",
								children: "Карта України"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/host",
								className: "transition-colors hover:text-foreground",
								children: "ROVVELA HOST"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/legal",
								className: "transition-colors hover:text-foreground",
								children: "Юридичні документи"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: `mailto:${SITE_EMAILS.support}`,
								className: "transition-colors hover:text-foreground",
								children: ["Підтримка: ", SITE_EMAILS.support]
							})
						]
					})]
				})
			})
		]
	});
}
//#endregion
export { ABOUT_CATEGORIES, AboutPage };
