import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "../_libs/react.mjs";
import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as Link } from "../_libs/@tanstack/react-router~AboutPage-DRrgG5qj~AdminAnalyticsAndPeople-BvjrPTKo~AdminInven~eck2eb0e+[...].mjs";
import { t as useNavigate } from "../_libs/tanstack__react-router6.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/favorites-G556gnBl.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LegacyFavoritesRedirect() {
	const navigate = useNavigate();
	(0, import_react.useEffect)(() => {
		navigate({
			to: "/account/favorites",
			replace: true
		});
	}, [navigate]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rovvela-canvas flex min-h-screen flex-col items-center justify-center gap-3 p-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-7 animate-spin rounded-full border-2 border-neutral-300 border-t-[#0F4C45]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
			to: "/account/favorites",
			className: "text-sm font-medium text-[#0F4C45] underline",
			children: "Перейти до обраного"
		})]
	});
}
//#endregion
export { LegacyFavoritesRedirect as component };
