//#region node_modules/.nitro/vite/services/ssr/assets/search-Dgf-dAbR.js
var DATE = /^\d{4}-\d{2}-\d{2}$/;
var GEO_CODE = /^[A-Za-z0-9_-]{2,40}$/;
function parseStringList(raw) {
	const arr = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [];
	const clean = Array.from(new Set(arr.filter((x) => typeof x === "string").map((x) => x.trim()).filter(Boolean).slice(0, 20)));
	return clean.length > 0 ? clean : void 0;
}
/** Reads the catalogue filters from the URL, dropping anything malformed. */
function parseHomeSearch(s) {
	const out = {};
	if (s["view"] === "list") out.view = "list";
	if (typeof s["cat"] === "string" && s["cat"]) out.cat = s["cat"];
	if (typeof s["q"] === "string" && s["q"]) out.q = s["q"].slice(0, 80);
	if (typeof s["geo"] === "string" && GEO_CODE.test(s["geo"].trim())) out.geo = s["geo"].trim();
	const radius = Number(s["radius"]);
	if (Number.isFinite(radius) && radius >= 5 && radius <= 150) out.radius = Math.round(radius);
	const max = Number(s["max"]);
	if (Number.isFinite(max) && max > 0) out.max = max;
	const rawAdults = Number(s["adults"]);
	const rawChildren = Number(s["children"]);
	const rawInfants = Number(s["infants"]);
	if (Number.isFinite(rawAdults) && rawAdults >= 1 || Number.isFinite(rawChildren) && rawChildren > 0 || Number.isFinite(rawInfants) && rawInfants > 0) {
		const adults = Number.isFinite(rawAdults) && rawAdults >= 1 ? Math.min(16, Math.floor(rawAdults)) : 1;
		const children = Number.isFinite(rawChildren) && rawChildren > 0 ? Math.min(Math.max(0, 16 - adults), Math.floor(rawChildren)) : 0;
		const infants = Number.isFinite(rawInfants) && rawInfants > 0 ? Math.min(5, Math.floor(rawInfants)) : 0;
		const total = adults + children;
		if (adults > 1 || children > 0 || infants > 0) {
			out.adults = adults;
			if (children > 0) out.children = children;
			if (infants > 0) out.infants = infants;
		}
		if (total > 1) out.guests = total;
	} else {
		const guests = Number(s["guests"]);
		if (Number.isFinite(guests) && guests > 1) {
			out.guests = Math.min(16, Math.floor(guests));
			out.adults = out.guests;
		}
	}
	if (typeof s["from"] === "string" && DATE.test(s["from"])) out.from = s["from"];
	if (typeof s["to"] === "string" && DATE.test(s["to"])) out.to = s["to"];
	const amenities = parseStringList(s["amenities"]);
	if (amenities) out.amenities = amenities;
	const features = parseStringList(s["features"]);
	if (features) out.features = features;
	return out;
}
function mergeSearch(prev, patch) {
	return parseHomeSearch({
		...prev,
		...patch
	});
}
//#endregion
export { parseHomeSearch as n, mergeSearch as t };
