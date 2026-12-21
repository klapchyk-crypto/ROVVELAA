import { i as __toESM } from "../_runtime.mjs";
import { t as require_react } from "./react.mjs";
import { k as replaceEqualDeep, m as invariant, n as dummyMatchContext, r as matchContext } from "./@tanstack/react-router~AboutPage-C6Ee3RL9~AdminAnalyticsAndPeople-D1HnfgMc~AdminInven~emhize5n+[...].mjs";
import { t as useRouter } from "./tanstack__react-router3.mjs";
import "./@tanstack/react-router~AdminLayout-DEKpEbbR~HostLayout-6viS7ikU~LegalPages-DSZdheeX~P~jw5obqm3+[...].mjs";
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
