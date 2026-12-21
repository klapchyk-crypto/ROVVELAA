import { i as __toESM } from "../_runtime.mjs";
import { B as isVisibleToTravelers, H as money, J as priceForDate, O as fmtDate, W as nightsLabel, X as resolveEffectiveCommissionPct, a as CATEGORY_MAP, h as addDays, l as DIRECT_PAYMENT_METHOD_LABELS, n as CANCELLATION, rt as toISODate, t as AMENITY_LABELS, x as calcPrice } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { M as getLockedBookingsForAvailability, N as getMonthDates, Nt as sendTravelerMessage, V as isDemoListingRecord, Y as loginWithGoogle, cn as useBookingLocks, d as canUseTestMode, g as cn, on as useApp, sn as useAuthSession, t as Button, u as bookingIssue, wt as reportListing, y as createBooking } from "./store-CgnIBMzV.mjs";
import { t as useI18n } from "./i18n-B0Ztag29.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-C6Ee3RL9~AdminAnalyticsAndPeople-D1HnfgMc~AdminInven~bmtzsy3p+[...].mjs";
import { r as getRouteApi } from "../_libs/@tanstack/react-router~host.listings_._id.edit-CdUdx7bI~listing._id-CKymuhHo~router-B~jgfa2nyk+[...].mjs";
import { n as useHydrated } from "../_libs/tanstack__react-router2.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react2.mjs";
import { n as Flag, r as Bath, t as Images } from "../_libs/lucide-react7.mjs";
import { t as BedDouble } from "../_libs/lucide-react8.mjs";
import { t as Check } from "../_libs/lucide-react18.mjs";
import { t as ChevronLeft } from "../_libs/lucide-react19.mjs";
import { t as ChevronRight } from "../_libs/lucide-react20.mjs";
import { t as Clock } from "../_libs/lucide-react26.mjs";
import { t as DoorOpen } from "../_libs/lucide-react29.mjs";
import { t as MapPin } from "../_libs/lucide-react45.mjs";
import { t as MessageSquare } from "../_libs/lucide-react47.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react57.mjs";
import { t as Star } from "../_libs/lucide-react58.mjs";
import { t as Users } from "../_libs/lucide-react62.mjs";
import { t as Wallet } from "../_libs/lucide-react63.mjs";
import { t as X } from "../_libs/lucide-react65.mjs";
import { c as Stepper, i as ListingStatusPill, l as inputClass, n as Empty, t as Avatar } from "./primitives-BwPL4X-G.mjs";
import { t as EmailVerificationCard } from "./email-verification-card-CKWW5uIg.mjs";
import { t as DateGrid } from "./date-grid-Bcft_Hr4.mjs";
import { n as LocationMap } from "./maps-BSGZCe4D.mjs";
import { a as TravelShell } from "./TravelShell-DH5XdL7Z.mjs";
import { a as readActiveSearchContext, t as FavButton } from "./ListingCard-CDrhxuRn.mjs";
import { a as DialogOverlay$1, i as DialogDescription$1, n as DialogClose, o as DialogPortal$1, r as DialogContent$1, s as DialogTitle$1, t as Dialog$1 } from "../_libs/radix-ui__react-dialog.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/listing._id-CKymuhHo.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Dialog = Dialog$1;
var DialogPortal = DialogPortal$1;
var DialogOverlay = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay$1, {
	ref,
	className: cn("fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className),
	...props
}));
DialogOverlay.displayName = DialogOverlay$1.displayName;
var DialogContent = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent$1, {
	ref,
	className: cn("fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-lg", className),
	...props,
	children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogClose, {
		className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "sr-only",
			children: "Close"
		})]
	})]
})] }));
DialogContent.displayName = DialogContent$1.displayName;
var DialogHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col space-y-1.5 text-center sm:text-left", className),
	...props
});
DialogHeader.displayName = "DialogHeader";
var DialogFooter = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className),
	...props
});
DialogFooter.displayName = "DialogFooter";
var DialogTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle$1, {
	ref,
	className: cn("text-lg font-semibold leading-none tracking-tight", className),
	...props
}));
DialogTitle.displayName = DialogTitle$1.displayName;
var DialogDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription$1, {
	ref,
	className: cn("text-sm text-muted-foreground", className),
	...props
}));
DialogDescription.displayName = DialogDescription$1.displayName;
var route = getRouteApi("/listing/$id");
function Gallery({ photos, title }) {
	const { t } = useI18n();
	const [open, setOpen] = (0, import_react.useState)(null);
	const shown = photos.slice(0, 5);
	const current = open ?? 0;
	const step = (d) => setOpen((current + d + photos.length) % photos.length);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "no-scrollbar -mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 md:hidden",
			children: photos.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => setOpen(i),
				className: "aspect-[4/3] w-[86%] shrink-0 snap-center overflow-hidden rounded-xl bg-secondary",
				"aria-label": `Фото ${i + 1}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: p,
					alt: `${title} — фото ${i + 1}`,
					width: 1400,
					height: 933,
					...i === 0 ? { fetchPriority: "high" } : { loading: "lazy" },
					className: "size-full object-cover"
				})
			}, i))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative hidden h-[27rem] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl md:grid",
			children: [shown.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => setOpen(i),
				"aria-label": `Фото ${i + 1}`,
				className: `group overflow-hidden bg-secondary ${i === 0 ? shown.length > 1 ? "col-span-2 row-span-2" : "col-span-4 row-span-2" : shown.length === 2 ? "col-span-2 row-span-2" : shown.length === 3 ? "col-span-2" : shown.length === 4 && i === 3 ? "col-span-2" : ""}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: p,
					alt: `${title} — фото ${i + 1}`,
					width: 1400,
					height: 933,
					...i === 0 ? { fetchPriority: "high" } : {},
					className: "size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
				})
			}, i)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "secondary",
				size: "sm",
				className: "absolute bottom-3 right-3 shadow-md",
				onClick: () => setOpen(0),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, {}),
					" ",
					t("listing.allPhotos"),
					" (",
					photos.length,
					")"
				]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: open !== null,
			onOpenChange: (o) => !o && setOpen(null),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
				"aria-describedby": void 0,
				className: "max-w-5xl border-0 bg-ink p-3 text-ink-foreground sm:p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, {
						className: "pr-8 text-sm font-medium",
						children: [
							title,
							" · ",
							current + 1,
							" / ",
							photos.length
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: photos[current],
								alt: `${title} — фото ${current + 1}`,
								className: "max-h-[70vh] w-full rounded-lg object-contain"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Попереднє фото",
								onClick: () => step(-1),
								className: "glass-ink absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "size-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": "Наступне фото",
								onClick: () => step(1),
								className: "glass-ink absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-5" })
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "no-scrollbar flex gap-2 overflow-x-auto",
						children: photos.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setOpen(i),
							"aria-label": `Перейти до фото ${i + 1}`,
							className: `h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 ${i === current ? "border-ember" : "border-transparent opacity-60"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: p,
								alt: "",
								loading: "lazy",
								decoding: "async",
								className: "size-full object-cover"
							})
						}, i))
					})
				]
			})
		})
	] });
}
function BookingCard({ listing, rating, from, to, onFromChange, onToChange }) {
	const app = useApp();
	const session = useAuthSession();
	const { t } = useI18n();
	useBookingLocks();
	const hydrated = useHydrated();
	const navigate = useNavigate();
	const def = CATEGORY_MAP[listing.category];
	const today = hydrated ? toISODate(/* @__PURE__ */ new Date()) : "";
	const [guests, setGuests] = (0, import_react.useState)(Math.min(2, listing.guests));
	const [busy, setBusy] = (0, import_react.useState)(false);
	const host = app.users.find((u) => u.id === listing.hostId || listing.hostUid && u.uid === listing.hostUid);
	const hostRestricted = Boolean(host?.newBookingsRestricted);
	const availableMethods = listing.acceptedPaymentMethods && listing.acceptedPaymentMethods.length > 0 ? listing.acceptedPaymentMethods : ["cash", "card_to_owner"];
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)(availableMethods[0] ?? "cash");
	const selectedMethod = availableMethods.includes(paymentMethod) ? paymentMethod : availableMethods[0] ?? "cash";
	const effectiveCommissionPct = resolveEffectiveCommissionPct(app.settings, listing, host);
	const price = calcPrice(listing, from, to, guests, effectiveCommissionPct, 0);
	const isDemo = isDemoListingRecord(listing);
	const canTest = canUseTestMode(app, session);
	const [useTestBooking, setUseTestBooking] = (0, import_react.useState)(Boolean(isDemo || listing.isTest));
	const effectiveIsTest = Boolean(isDemo || listing.isTest || canTest && useTestBooking);
	const demoBlockedForVisitor = isDemo && !canTest;
	const visible = isVisibleToTravelers(listing, app.disabledCategories, app.regions.filter((r) => !r.enabled).map((r) => r.id), false, canTest);
	const occupiedBookings = effectiveIsTest ? app.bookings.filter((b) => Boolean(b.isTest)) : getLockedBookingsForAvailability(listing.id, app.bookings.filter((b) => !b.isTest));
	const error = from && to ? bookingIssue(listing, occupiedBookings, from, to, guests) : "";
	const ready = Boolean(from && to) && !error && visible && !demoBlockedForVisitor && !hostRestricted;
	const book = async () => {
		if (demoBlockedForVisitor) {
			toast.info("Об'єкт наразі недоступний для бронювання");
			return;
		}
		if (hostRestricted) {
			toast.error("Власник тимчасово обмежений у прийомі нових бронювань");
			return;
		}
		if (!session.uid) {
			toast.info("Увійдіть або зареєструйтеся, щоб завершити бронювання");
			navigate({ to: "/login" });
			return;
		}
		if (!session.emailVerified) {
			toast.info("Спочатку підтвердіть електронну пошту");
			navigate({ to: "/login" });
			return;
		}
		setBusy(true);
		try {
			const id = createBooking(listing.id, from, to, guests, {
				initialStatus: "pending",
				paymentMethod: selectedMethod,
				...effectiveIsTest ? { isTest: true } : {}
			});
			toast.success(effectiveIsTest ? `Тестову заявку ${id} (TEST) надіслано власнику` : `Заявку на бронювання ${id} надіслано власнику`, { description: "Очікуйте підтвердження власника. Після підтвердження дати закріпляться в календарі, оплата — безпосередньо власнику." });
			await navigate({ to: "/account/bookings" });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося створити бронювання");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "glass-sheet rounded-2xl p-5 lg:sticky lg:top-20",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "tabular font-display text-2xl font-semibold",
						children: money(listing.price, listing.currency)
					}),
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm text-muted-foreground",
						children: def.unit
					})
				] }), (rating ?? listing.rating) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "tabular flex items-center gap-1 text-sm font-medium",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-4 fill-ember text-ember" }),
						" ",
						(rating ?? listing.rating).toFixed(1)
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid grid-cols-2 gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: t("listing.checkin")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						"aria-label": "Дата заїзду",
						min: today,
						value: from,
						className: inputClass,
						onChange: (e) => {
							const v = e.target.value;
							onFromChange(v);
							if (v && (!to || to <= v)) onToChange(addDays(v, Math.max(1, listing.minNights)));
						}
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: t("listing.checkout")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						"aria-label": "Дата виїзду",
						min: from ? addDays(from, 1) : today,
						value: to,
						onChange: (e) => onToChange(e.target.value),
						className: inputClass
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stepper, {
					label: t("listing.guests"),
					value: guests,
					min: 1,
					max: listing.guests,
					onChange: setGuests
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: t("listing.paymentMethodLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						"aria-label": "Спосіб оплати власнику",
						value: selectedMethod,
						onChange: (e) => setPaymentMethod(e.target.value),
						className: inputClass,
						children: availableMethods.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: m,
							children: DIRECT_PAYMENT_METHOD_LABELS[m]
						}, m))
					})]
				}), listing.paymentInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1.5 text-xs text-muted-foreground",
					children: listing.paymentInstructions
				})]
			}),
			hostRestricted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				role: "alert",
				className: "mt-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive",
				children: "Прийом нових бронювань для цього власника тимчасово обмежено платформою."
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				role: "alert",
				className: "mt-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive",
				children: error
			}),
			from && to && !error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "mt-4 space-y-1.5 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-muted-foreground",
							children: nightsLabel(price.nights)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "tabular",
							children: money(price.base, listing.currency)
						})]
					}),
					price.extraGuests > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-muted-foreground",
							children: t("listing.extraGuests")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "tabular",
							children: money(price.extraGuests, listing.currency)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between border-t pt-2 text-base font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("listing.totalToHost") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "tabular",
							"data-testid": "booking-total",
							children: money(price.total, listing.currency)
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 rounded-lg border bg-secondary/40 px-3 py-2 text-xs text-foreground/85",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: t("listing.directPaymentTitle")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-0.5 text-muted-foreground",
					children: [
						t("listing.directPaymentNote"),
						" ",
						CANCELLATION[listing.cancellation].text
					]
				})]
			}),
			canTest && !isDemo && !listing.isTest && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-3 flex items-center gap-2 rounded-lg border border-amber-300/60 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "checkbox",
					checked: useTestBooking,
					onChange: (e) => setUseTestBooking(e.target.checked),
					className: "accent-primary"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "TEST MODE:" }), " створити ізольоване тестове бронювання"] })]
			}),
			canTest && (isDemo || listing.isTest) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 rounded-lg border border-amber-300/60 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "TEST MODE активний:" }), " бронювання пройде в ізольованому тестовому контурі."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "mt-4 h-11 w-full text-base",
				disabled: demoBlockedForVisitor || hostRestricted || busy || !visible || session.uid !== null && session.emailVerified && !ready,
				onClick: book,
				children: demoBlockedForVisitor ? t("listing.unavailableBtn") : hostRestricted ? t("listing.hostRestrictedBtn") : !session.uid ? t("listing.loginToBook") : !session.emailVerified ? t("listing.verifyToBook") : effectiveIsTest ? t("listing.reserveTestBtn") : t("listing.reserveBtn")
			}),
			!session.uid && !demoBlockedForVisitor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-xs text-muted-foreground",
				children: [
					t("listing.loginHintPrefix"),
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/login",
						className: "font-medium text-primary hover:underline",
						children: t("listing.loginHintLink")
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 flex items-start gap-1.5 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mt-px size-3.5 shrink-0" }), effectiveIsTest ? "Тестове бронювання (TEST) ізольоване від реальних фінансів, комісій і календаря гостей." : "Заявка надсилається власнику на підтвердження. Після підтвердження дати закріплюються в календарі, а оплата проживання здійснюється безпосередньо власнику."]
			})
		]
	});
}
function ListingPage() {
	const { id } = route.useParams();
	const app = useApp();
	const session = useAuthSession();
	useBookingLocks();
	const hydrated = useHydrated();
	const nowRef = (0, import_react.useMemo)(() => /* @__PURE__ */ new Date(), []);
	(0, import_react.useEffect)(() => {
		if (!id || typeof window === "undefined") return;
		try {
			const raw = window.localStorage.getItem("rovvela_recently_viewed");
			const prev = raw ? JSON.parse(raw) : [];
			const next = [id, ...prev.filter((x) => typeof x === "string" && x !== id)].slice(0, 8);
			window.localStorage.setItem("rovvela_recently_viewed", JSON.stringify(next));
		} catch {}
	}, [id]);
	const [calYear, setCalYear] = (0, import_react.useState)(nowRef.getFullYear());
	const [calMonth, setCalMonth] = (0, import_react.useState)(nowRef.getMonth());
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [msgOpen, setMsgOpen] = (0, import_react.useState)(false);
	const [msgText, setMsgText] = (0, import_react.useState)("");
	const [authBusy, setAuthBusy] = (0, import_react.useState)(false);
	const [reportOpen, setReportOpen] = (0, import_react.useState)(false);
	const [reportText, setReportText] = (0, import_react.useState)("");
	const listing = app.listings.find((l) => l.id === id);
	const monthPrices = (0, import_react.useMemo)(() => {
		const map = {};
		if (!listing) return map;
		for (const iso of getMonthDates(calYear, calMonth)) map[iso] = priceForDate(listing, iso);
		return map;
	}, [
		listing,
		calYear,
		calMonth
	]);
	if (!listing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelShell, { children: hydrated ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
		title: "Об'єкт не знайдено",
		text: "Можливо, його видалено або посилання неточне.",
		action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/",
				children: "До карти"
			})
		})
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-96 animate-pulse rounded-xl bg-secondary" }) });
	const def = CATEGORY_MAP[listing.category];
	const region = app.regions.find((r) => r.id === listing.region)?.name ?? "";
	const host = app.users.find((u) => u.id === listing.hostId || listing.hostUid && u.uid === listing.hostUid);
	const reviews = app.reviews.filter((r) => r.listingId === listing.id && r.status !== "hidden");
	const displayReviewsCount = Math.max(listing.reviewsCount, reviews.length);
	const computedRating = reviews.length > 0 ? Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length * 10) / 10 : 0;
	const displayRating = listing.rating > 0 && reviews.length <= listing.reviewsCount ? listing.rating : computedRating;
	const occupiedDates = getLockedBookingsForAvailability(listing.id, app.bookings).filter((b) => b.listingId === listing.id && (b.status === "confirmed" || b.status === "checked_in")).flatMap((b) => {
		const nights = Math.max(1, Math.round((Date.parse(b.to) - Date.parse(b.from)) / 864e5));
		return Array.from({ length: nights }, (_, i) => addDays(b.from, i));
	});
	const facts = [
		{
			icon: Users,
			text: `до ${listing.guests} гостей`
		},
		...def.fields.includes("bedrooms") ? [{
			icon: DoorOpen,
			text: `${listing.bedrooms} спалень`
		}] : [],
		...def.fields.includes("beds") ? [{
			icon: BedDouble,
			text: `${listing.beds} ліжок`
		}] : [],
		...def.fields.includes("bathrooms") ? [{
			icon: Bath,
			text: `${listing.bathrooms} санвузлів`
		}] : [],
		...!def.fields.includes("beds") ? [{
			icon: MapPin,
			text: `${def.sleepsLabel.toLowerCase()}: ${listing.sleeps}`
		}] : []
	];
	const handleRangeChange = (nextFrom, nextTo) => {
		setFrom(nextFrom);
		setTo(nextTo);
		if (nextFrom && nextTo) toast.success(`Обрано період: ${fmtDate(nextFrom, false)} – ${fmtDate(nextTo, false)}`);
		else if (nextFrom) toast.info(`Заїзд: ${fmtDate(nextFrom, false)} — тепер оберіть дату виїзду`);
	};
	const handleSendMessage = () => {
		try {
			sendTravelerMessage(listing.id, msgText);
			setMsgText("");
			setMsgOpen(false);
			toast.success("Повідомлення надіслано власнику", { description: "Продовжити переписку можна у розділі «Повідомлення»." });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати повідомлення");
		}
	};
	const handleReportListing = () => {
		try {
			reportListing(listing.id, reportText);
			setReportText("");
			setReportOpen(false);
			toast.success("Скаргу надіслано адміністраторам", { description: "Ми перевіримо це оголошення та вживемо заходів у разі порушень." });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Не вдалося надіслати скаргу");
		}
	};
	const backSearch = readActiveSearchContext();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(TravelShell, {
		wide: true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "sm",
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							search: backSearch,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {}),
								" ",
								backSearch.q ? `До пошуку (${backSearch.q})` : "До карти"
							]
						})
					}),
					listing.isTest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-200",
						children: "TEST MODE"
					}),
					listing.status !== "published" && listing.status !== "demo" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListingStatusPill, { status: listing.status })
				]
			}),
			listing.isTest ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mb-4 rounded-lg border border-amber-400/50 bg-amber-50/70 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "TEST MODE:" }), " це ізольоване тестове оголошення видиме лише адміністратору та дозволеним тестувальникам."]
			}) : listing.status !== "published" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-4 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm",
				children: "Це попередній перегляд: об'єкт не опубліковано, мандрівники його не бачать і забронювати не можуть."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium uppercase tracking-widest text-muted-foreground",
							children: def.label
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1 text-2xl font-semibold sm:text-3xl",
							children: listing.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4" }),
									listing.city,
									", ",
									region,
									" область"
								]
							}), displayRating > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "tabular flex items-center gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-4 fill-ember text-ember" }),
									displayRating.toFixed(1),
									" · ",
									displayReviewsCount,
									" відгуків"
								]
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FavButton, {
					id: listing.id,
					className: "size-10 shadow-none"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gallery, {
				photos: listing.photos,
				title: listing.title
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_23rem]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 space-y-8",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "flex flex-wrap gap-2",
							children: facts.map(({ icon: Icon, text }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 text-primary" }), text]
							}, text))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-lg font-semibold",
								children: "Опис"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 whitespace-pre-line leading-relaxed text-foreground/85",
								children: listing.description
							}),
							listing.features.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 flex flex-wrap gap-1.5",
								children: listing.features.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "rounded-full bg-secondary px-2.5 py-1 text-xs font-medium",
									children: f
								}, f))
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: "Зручності"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-3 grid gap-x-6 gap-y-2.5 sm:grid-cols-2",
							children: listing.amenities.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 shrink-0 text-success" }), AMENITY_LABELS[a] ?? a]
							}, a))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: "Умови проживання"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border bg-card p-4 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "mb-2 size-4 text-primary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-medium",
											children: [
												"Заїзд після ",
												listing.checkIn,
												", виїзд до ",
												listing.checkOut
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-muted-foreground",
											children: ["Мінімальний термін — ", nightsLabel(listing.minNights)]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border bg-card p-4 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mb-2 size-4 text-primary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-medium",
											children: ["Скасування: ", CANCELLATION[listing.cancellation].label.toLowerCase()]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-muted-foreground",
											children: CANCELLATION[listing.cancellation].text
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border bg-card p-4 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "mb-2 size-4 text-primary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-medium",
											children: ["У ціну включено гостей: ", listing.includedGuests]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-muted-foreground",
											children: listing.extraGuestFee > 0 ? `Кожен додатковий гість — ${money(listing.extraGuestFee, listing.currency)} за ніч` : "Додаткові гості без доплати"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border bg-card p-4 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "mb-2 size-4 text-primary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium",
											children: "Оплата безпосередньо власнику при заселенні"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-muted-foreground",
											children: [(listing.acceptedPaymentMethods?.length ? listing.acceptedPaymentMethods : ["cash", "card_to_owner"]).map((m) => DIRECT_PAYMENT_METHOD_LABELS[m]).join(" · "), listing.deposit > 0 ? ` · Застава ${money(listing.deposit, listing.currency)}` : ""]
										})
									]
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-baseline justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-lg font-semibold",
									children: "Календар доступності та цін"
								}), (from || to) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "ghost",
									size: "sm",
									onClick: () => {
										setFrom("");
										setTo("");
									},
									children: "Очистити дати"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-sm text-muted-foreground",
								children: [
									"Оберіть дату заїзду та виїзду. День виїзду може збігатися з днем заїзду наступного гостя; мінімум — ",
									nightsLabel(listing.minNights),
									"."
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 rounded-xl border bg-card p-4",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateGrid, {
									mode: "traveler",
									blocked: listing.blockedDates,
									occupied: occupiedDates,
									prices: monthPrices,
									currency: listing.currency,
									blockedReasons: listing.blockedReasons ?? {},
									selectedFrom: from,
									selectedTo: to,
									initialYear: calYear,
									initialMonth: calMonth,
									onMonthChange: (y, m) => {
										setCalYear(y);
										setCalMonth(m);
									},
									onRangeChange: handleRangeChange
								})
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-lg font-semibold",
								children: "Розташування"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-sm text-muted-foreground",
								children: [
									listing.address,
									", ",
									listing.city,
									" · точні орієнтири надаються після підтвердження"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "relative z-0 mt-3 h-72 overflow-hidden rounded-xl border",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocationMap, {
									lat: listing.lat,
									lng: listing.lng
								})
							})
						] }),
						host && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-w-0 items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
									name: host.name,
									className: "size-12 text-sm"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-medium",
										children: ["Власник: ", host.name]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-muted-foreground",
										children: ["На ROVVELA з ", fmtDate(host.joinedAt)]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									onClick: () => setMsgOpen(true),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, {}), " Написати власнику"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "ghost",
									size: "sm",
									onClick: () => setReportOpen(true),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, {}), " Поскаржитися"]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: "Відгуки"
						}), reviews.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted-foreground",
							children: "Поки що немає відгуків."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-3 grid gap-3 sm:grid-cols-2",
							children: reviews.slice(0, 6).map((r) => {
								const author = app.users.find((u) => u.id === r.authorId || r.authorUid && u.uid === r.authorUid)?.name ?? "Гість";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "rounded-xl border bg-card p-4 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, { name: author }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0 flex-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "truncate font-medium",
														children: author
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-muted-foreground",
														children: fmtDate(r.at)
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "tabular flex items-center gap-1 font-medium",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-3.5 fill-ember text-ember" }), r.rating]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2.5 text-foreground/85",
											children: r.text
										}),
										r.reply && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-2.5 rounded-md bg-muted px-3 py-2 text-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium",
													children: "Відповідь власника:"
												}),
												" ",
												r.reply
											]
										})
									]
								}, r.id);
							})
						})] })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "min-w-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingCard, {
						listing,
						rating: displayRating,
						from,
						to,
						onFromChange: setFrom,
						onToChange: setTo
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: msgOpen,
				onOpenChange: setMsgOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Повідомлення власнику" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: host ? `${host.name} · ${listing.title}` : listing.title }),
					!session.uid ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "Увійдіть через Google або Email, щоб розпочати переписку з власником."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								asChild: true,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/login",
									children: "Перейти до входу"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								disabled: authBusy,
								onClick: () => {
									setAuthBusy(true);
									loginWithGoogle().catch((err) => {
										toast.error(err instanceof Error ? err.message : "Не вдалося увійти");
										setAuthBusy(false);
									});
								},
								children: "Увійти через Google"
							})]
						})]
					}) : !session.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmailVerificationCard, { compact: true }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "space-y-3",
						onSubmit: (e) => {
							e.preventDefault();
							handleSendMessage();
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							required: true,
							rows: 4,
							value: msgText,
							onChange: (e) => setMsgText(e.target.value),
							placeholder: "Запитайте про заїзд, зручності або умови проживання…",
							className: `${inputClass} h-auto py-2`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => setMsgOpen(false),
								children: "Скасувати"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								disabled: !msgText.trim(),
								children: "Надіслати"
							})]
						})]
					})
				] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: reportOpen,
				onOpenChange: setReportOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Поскаржитися на оголошення" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: listing.title }),
					!session.uid ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "Увійдіть в акаунт, щоб надіслати скаргу адміністрації ROVVELA."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/login",
								children: "Увійти в акаунт"
							})
						})]
					}) : !session.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmailVerificationCard, { compact: true }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "space-y-3",
						onSubmit: (e) => {
							e.preventDefault();
							handleReportListing();
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							required: true,
							minLength: 5,
							rows: 4,
							value: reportText,
							onChange: (e) => setReportText(e.target.value),
							placeholder: "Опишіть, що саме викликає підозру або порушує правила платформи…",
							className: `${inputClass} h-auto py-2`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => setReportOpen(false),
								children: "Скасувати"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								variant: "destructive",
								disabled: reportText.trim().length < 5,
								children: "Надіслати скаргу"
							})]
						})]
					})
				] })
			})
		]
	});
}
var SplitComponent = ListingPage;
//#endregion
export { SplitComponent as component };
