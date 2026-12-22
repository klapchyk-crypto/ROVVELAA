import { i as useRouter } from "./@tanstack/react-router~AboutPage-SzXI9OKl~AdminAnalyticsAndPeople-BnCr9yP-~AdminFinan~h0pq2mil+[...].mjs";
import "./@tanstack/react-router~AdminAnalyticsAndPeople-BnCr9yP-~AdminFinanceDisputesAndSystem~kz1b2jbk+[...].mjs";
import "./tanstack__react-router3.mjs";
//#region node_modules/@tanstack/react-router/dist/esm/useRouterState.js
/**
* Subscribe to the router's state store with optional selection and
* structural sharing for render optimization.
*
* Options:
* - `select`: Project the full router state to a derived slice
* - `structuralSharing`: Replace-equal semantics for stable references
* - `router`: Read state from a specific router instance instead of context
*
* @returns The selected router state (or the full state by default).
* @link https://tanstack.com/router/latest/docs/framework/react/api/router/useRouterStateHook
*/
function useRouterState(opts) {
	const contextRouter = useRouter({ warn: opts?.router === void 0 });
	const router = opts?.router || contextRouter;
	{
		const state = router.stores.__store.get();
		return opts?.select ? opts.select(state) : state;
	}
}
//#endregion
export { useRouterState as t };
