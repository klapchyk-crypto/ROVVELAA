import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { t as ClientOnly } from "../_libs/tanstack__react-router2.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/maps-BSGZCe4D.js
var import_jsx_runtime = require_jsx_runtime();
var Skeleton = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 animate-pulse bg-secondary" });
var Box = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "size-full animate-pulse bg-secondary" });
function ExploreMap(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClientOnly, { fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Skeleton, {}) });
}
function LocationMap(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClientOnly, { fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Box, {}) });
}
//#endregion
export { LocationMap as n, ExploreMap as t };
