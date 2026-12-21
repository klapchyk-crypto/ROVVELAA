import { t as require_jsx_runtime } from "../_libs/react2.mjs";
import { TravelerBookingsPage } from "./TravelerBookingsPage-BEhOpg6N.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/TravelerHomePage-DHCoFTsW.js
var import_jsx_runtime = require_jsx_runtime();
/**
* Opening /account goes straight into the user's Bookings view with a warm personal greeting —
* no redundant intermediate "Traveler Dashboard" with duplicate shortcut cards.
*/
function TravelerHomePage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TravelerBookingsPage, { showGreeting: true });
}
//#endregion
export { TravelerHomePage };
