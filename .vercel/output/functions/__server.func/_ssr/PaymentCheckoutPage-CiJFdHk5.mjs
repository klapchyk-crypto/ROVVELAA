import { i as __toESM } from "../_runtime.mjs";
import { H as money, O as fmtDate, l as DIRECT_PAYMENT_METHOD_LABELS } from "./ssr.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { E as fetchPaymentStatus, g as cn, on as useApp, t as Button } from "./store-CgnIBMzV.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-C6Ee3RL9~AdminAnalyticsAndPeople-D1HnfgMc~AdminInven~bmtzsy3p+[...].mjs";
import { t as useParams } from "../_libs/tanstack__react-router5.mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
import { t as ArrowLeft } from "../_libs/lucide-react2.mjs";
import { t as Info } from "../_libs/lucide-react37.mjs";
import { t as ShieldCheck } from "../_libs/lucide-react57.mjs";
import { t as Wallet } from "../_libs/lucide-react63.mjs";
import { t as Card } from "./card-HHocQ09H.mjs";
import { a as TravelShell } from "./TravelShell-DH5XdL7Z.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/PaymentCheckoutPage-CiJFdHk5.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var badgeVariants = cva("inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2", {
	variants: { variant: {
		default: "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
		secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
		destructive: "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
		outline: "text-foreground"
	} },
	defaultVariants: { variant: "default" }
});
function Badge({ className, variant, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(badgeVariants({ variant }), className),
		...props
	});
}
function PaymentCheckoutPage() {
	const { orderId } = useParams({ from: "/pay/$orderId" });
	const app = useApp();
	const nav = useNavigate();
	const [statusData, setStatusData] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		let active = true;
		setLoading(true);
		fetchPaymentStatus(orderId).then((res) => {
			if (!active) return;
			setStatusData(res);
			setLoading(false);
		});
		return () => {
			active = false;
		};
	}, [orderId]);
	const order = statusData?.order;
	const booking = app.bookings.find((b) => b.paymentOrderId === orderId || order && b.id === order.bookingId);
	const listing = booking ? app.listings.find((l) => l.id === booking.listingId) : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelShell, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-2xl px-4 py-8 md:px-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/account/bookings",
			className: "mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), " Повернутися до моїх бронювань"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "glass-sheet space-y-5 rounded-2xl border-0 p-6 sm:p-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "mt-0.5 size-6 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-xl font-semibold",
							children: "Оплата проживання безпосередньо власнику при заселенні"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm leading-relaxed text-muted-foreground",
							children: "ROVVELA не приймає онлайн-оплату за проживання та не зберігає кошти мандрівників. Розрахунок за проживання здійснюється напряму власнику при заселенні або в іншому погодженому сторонами порядку."
						})]
					})]
				}),
				!loading && order && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 rounded-xl border bg-muted/40 p-4 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium",
								children: "Архівний запис замовлення"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "secondary",
								children: order.status
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono text-xs text-muted-foreground",
							children: ["Order ID: ", order.orderId]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								order.listingTitle,
								" · ",
								money(order.amount, order.currency)
							]
						})
					]
				}),
				booking && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5 rounded-xl border p-4 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-medium",
							children: [
								"Бронювання ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono",
									children: booking.id
								}),
								listing ? ` · ${listing.title}` : ""
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								fmtDate(booking.from, false),
								" – ",
								fmtDate(booking.to),
								" · ",
								booking.nights,
								" ноч. ·",
								" ",
								money(booking.total, booking.currency)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								"Спосіб оплати власнику:",
								" ",
								DIRECT_PAYMENT_METHOD_LABELS[booking.paymentMethod ?? "cash"]
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "mt-0.5 size-4 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Деталі бронювання, підтвердження проживання та правила скасування доступні у розділі «Мої бронювання» та у",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/legal/$slug",
							params: { slug: "booking-rules" },
							className: "text-foreground underline",
							children: "Правилах бронювання ROVVELA"
						}),
						"."
					] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => void nav({ to: "/account/bookings" }),
						children: "Перейти до моїх бронювань"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						onClick: () => void nav({ to: "/" }),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "mr-1.5 size-4" }), " На карту України"]
					})]
				})
			]
		})]
	}) });
}
//#endregion
export { PaymentCheckoutPage };
