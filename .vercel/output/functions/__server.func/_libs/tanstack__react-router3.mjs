import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "./react.mjs";
import { g as invariant, i as useRouter, j as replaceEqualDeep, n as dummyMatchContext, r as matchContext } from "./@tanstack/react-router~AboutPage-q5sxxu9I~AdminAnalyticsAndPeople-Co0v0SVi~AdminFinan~f9bg9rca+[...].mjs";
import "./@tanstack/react-router~AdminAnalyticsAndPeople-Co0v0SVi~AdminFinanceDisputesAndSystem~lqagz1ga+[...].mjs";
//#region node_modules/@tanstack/react-router/dist/esm/useMatch.js
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function useStructuralSharing(opts, router) {
	const previousResult = import_react.useRef();
	return (slice) => {
		const selected = opts?.select ? opts.select(slice) : slice;
		if (opts?.structuralSharing ?? router.options.defaultStructuralSharing) return previousResult.current = replaceEqualDeep(previousResult.current, selected);
		return selected;
	};
}
/**
* Read and select the nearest or targeted route match.
* @link https://tanstack.com/router/latest/docs/framework/react/api/router/useMatchHook
*/
function useMatch(opts) {
	const router = useRouter();
	const nearestRouteId = import_react.useContext(opts.from ? dummyMatchContext : matchContext);
	const routeId = opts.from ?? nearestRouteId;
	const matchStore = router.stores.getMatchStore(routeId);
	{
		const match = matchStore.get();
		if (!match) {
			if (opts.shouldThrow ?? true) invariant();
			return;
		}
		return opts.select ? opts.select(match) : match;
	}
}
//#endregion
export { useStructuralSharing as n, useMatch as t };
