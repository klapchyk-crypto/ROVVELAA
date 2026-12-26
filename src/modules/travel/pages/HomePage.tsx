import { getRouteApi, Link, useHydrated } from "@tanstack/react-router";
import {
  AlertTriangle,
  LayoutGrid,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  Star,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { useI18n } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { AMENITY_LABELS, CATEGORIES, CATEGORY_MAP } from "@/modules/shared/catalog";
import { money, plural, toISODate } from "@/modules/shared/format";
import { bookingIssue } from "@/modules/shared/booking-rules";
import { isVisibleToTravelers } from "@/modules/shared/rules";
import {
  canUseTestMode,
  getLockedBookingsForAvailability,
  refreshFromSupabase,
  useApp,
  useAuthSession,
  useBookingLocks,
  useCatalogSync,
} from "@/modules/shared/store";
import type { Listing } from "@/modules/shared/types";
import {
  detectApproximateLocationByIp,
  detectUserLocationAndSettlement,
  GEOLOCATION_MESSAGES,
  readStoredUserLocation,
  saveActiveSearchContext,
  saveStoredUserLocation,
} from "@/modules/shared/geolocation";
import {
  defaultRadiusForSettlement,
  defaultZoomForTarget,
  findNearbySettlements,
  foldCyrillic,
  haversineKm,
  resolveLocationTarget,
  settlementShortType,
  type GeoSettlement,
} from "@/modules/shared/ukraine-geo";
import { CategoryIcon } from "@/modules/shared/ui/category-icon";
import { Empty, Logo } from "@/modules/shared/ui/primitives";
import { PWAInstallButton } from "@/modules/shared/ui/pwa-controls";
import { RoleMenu } from "@/modules/shared/ui/role-menu";
import { useUkraineGeo } from "@/modules/shared/ui/settlement-picker";
import type { MapFocus, MapSelectedPlace, MapUserLocation } from "../ExploreMap";
import { FavButton, ListingCard } from "../ListingCard";
import {
  computeDefaultSafeInsets,
  computePopupPlacement,
  DEFAULT_POPUP_HEIGHT,
  DEFAULT_POPUP_WIDTH,
  type MapSafeInsets,
  type SelectedPinScreenPosition,
} from "../map-geometry";
import { ExploreMap } from "../maps";
import { mergeSearch } from "../search";
import { SearchBar, type SearchValue } from "../SearchBar";
import { TravelNavLinks } from "../TravelShell";

const route = getRouteApi("/");
const PRICE_CAP = 7000;
const EMPTY_STRINGS: string[] = [];
const FILTER_AMENITIES = [
  "wifi",
  "parking",
  "kitchen",
  "pets",
  "sauna",
  "hottub",
  "ac",
  "electricity",
  "water",
  "lake",
  "fireplace",
];
const FILTER_FEATURES = [
  "Вид на гори",
  "Біля води",
  "Історичний центр",
  "Самостійне заселення",
  "Закрита територія",
  "Дика природа",
];

function SelectedCard({
  listing,
  region,
  pinPosition,
  safeInsets,
  onClose,
}: {
  listing: Listing;
  region: string;
  pinPosition: SelectedPinScreenPosition | null;
  safeInsets: MapSafeInsets;
  onClose: () => void;
}) {
  const def = CATEGORY_MAP[listing.category];
  const cardRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: DEFAULT_POPUP_WIDTH,
    height: DEFAULT_POPUP_HEIGHT,
  });

  useEffect(() => {
    setImgFailed(false);
  }, [listing.id, listing.photos]);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const sync = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCardSize((prev) =>
          Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2
            ? { width: Math.round(rect.width), height: Math.round(rect.height) }
            : prev,
        );
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(node);
    return () => ro.disconnect();
  }, [listing.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const viewportWidth =
    pinPosition?.viewportWidth || (typeof window !== "undefined" ? window.innerWidth : 1024);
  const viewportHeight =
    pinPosition?.viewportHeight || (typeof window !== "undefined" ? window.innerHeight : 768);

  const placement = useMemo(() => {
    const pinX = pinPosition && pinPosition.id === listing.id ? pinPosition.x : viewportWidth / 2;
    const pinY =
      pinPosition && pinPosition.id === listing.id
        ? pinPosition.y
        : viewportHeight - safeInsets.bottom;
    return computePopupPlacement({
      pinX,
      pinY,
      viewportWidth,
      viewportHeight,
      insets: safeInsets,
      cardWidth: DEFAULT_POPUP_WIDTH,
      cardHeight: cardSize.height,
    });
  }, [pinPosition, listing.id, viewportWidth, viewportHeight, safeInsets, cardSize.height]);

  const coverPhoto = !imgFailed && listing.photos[0] ? listing.photos[0] : "";
  const primaryFeature = listing.features[0] ?? "";
  const locationText = region ? `${listing.city}, ${region} обл.` : listing.city;

  return (
    <div
      ref={cardRef}
      key={listing.id}
      role="dialog"
      aria-label={`Картка об'єкта: ${listing.title}`}
      data-testid="map-card"
      data-popup-side={placement.side}
      style={{
        left: `${placement.left}px`,
        top: `${placement.top}px`,
        width: `${placement.width}px`,
      }}
      onClick={(e) => e.stopPropagation()}
      className="glass-sheet fixed z-[35] animate-rise rounded-2xl text-card-foreground"
    >
      {/* Subtle directional caret connecting the popup card visually to the clicked price marker */}
      {placement.side === "right" && placement.arrowOffset !== null && (
        <span
          aria-hidden="true"
          style={{ top: `${placement.arrowOffset}px` }}
          className="pointer-events-none absolute -left-1.5 size-3 -translate-y-1/2 rotate-45 border-b border-l border-white/70 bg-white/80"
        />
      )}
      {placement.side === "left" && placement.arrowOffset !== null && (
        <span
          aria-hidden="true"
          style={{ top: `${placement.arrowOffset}px` }}
          className="pointer-events-none absolute -right-1.5 size-3 -translate-y-1/2 rotate-45 border-r border-t border-white/70 bg-white/80"
        />
      )}
      {placement.side === "top" && placement.arrowOffset !== null && (
        <span
          aria-hidden="true"
          style={{ left: `${placement.arrowOffset}px` }}
          className="pointer-events-none absolute -bottom-1.5 size-3 -translate-x-1/2 rotate-45 border-b border-r border-white/70 bg-white/80"
        />
      )}
      {placement.side === "bottom" && placement.arrowOffset !== null && (
        <span
          aria-hidden="true"
          style={{ left: `${placement.arrowOffset}px` }}
          className="pointer-events-none absolute -top-1.5 size-3 -translate-x-1/2 rotate-45 border-l border-t border-white/70 bg-white/80"
        />
      )}

      <div className="relative overflow-hidden rounded-2xl">
        <Link
          to="/listing/$id"
          params={{ id: listing.id }}
          className="grid grid-cols-[7.25rem_minmax(0,1fr)] sm:grid-cols-[8.25rem_minmax(0,1fr)]"
        >
          <div className="relative min-h-[8.5rem] w-full bg-secondary">
            {coverPhoto ? (
              <img
                src={coverPhoto}
                alt={listing.title}
                width={1400}
                height={933}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="size-full object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center bg-secondary text-muted-foreground">
                <CategoryIcon id={listing.category} className="size-7 opacity-60" />
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-1 p-3 pr-10">
            <span className="inline-flex w-fit max-w-full items-center gap-1 truncate rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-secondary-foreground sm:text-[10.5px]">
              <CategoryIcon id={listing.category} className="size-3 shrink-0" />
              <span className="truncate">{def.label}</span>
            </span>
            <h2 className="line-clamp-2 font-sans text-base font-semibold leading-snug tracking-normal text-foreground sm:text-[14.5px]">
              {listing.title}
            </h2>
            <p className="flex items-center gap-1 text-[13.5px] text-muted-foreground sm:text-xs">
              <MapPin className="size-3.5 shrink-0 sm:size-3" />
              <span className="truncate">{locationText}</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] text-muted-foreground sm:text-[11.5px]">
              <span className="inline-flex items-center gap-1">
                <Users className="size-3.5 shrink-0 sm:size-3" />
                до {listing.guests}
              </span>
              {primaryFeature && <span className="truncate">· {primaryFeature}</span>}
            </div>
            <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
              <span className="min-w-0 text-sm">
                <span className="tabular font-display text-lg font-semibold text-foreground">
                  {money(listing.price, listing.currency)}
                </span>{" "}
                <span className="text-[13px] text-muted-foreground sm:text-[11.5px]">{def.unit}</span>
              </span>
              {listing.rating > 0 && (
                <span className="tabular flex shrink-0 items-center gap-1 text-[13.5px] font-medium text-foreground sm:text-xs">
                  <Star className="size-3.5 fill-ember text-ember" />
                  {listing.rating.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        </Link>
        <div className="absolute right-2 top-2 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Закрити картку"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="grid size-7 place-items-center rounded-full border border-foreground/10 bg-card/90 text-foreground shadow-xs transition-colors hover:bg-accent"
          >
            <X className="size-3.5" />
          </button>
          <FavButton
            id={listing.id}
            className="size-7 border border-foreground/10 bg-card/90 shadow-xs"
          />
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  const app = useApp();
  const locks = useBookingLocks();
  const catalogSync = useCatalogSync();
  const hydrated = useHydrated();
  const { index: geoIndex } = useUkraineGeo();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const headerRef = useRef<HTMLElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPinPos, setSelectedPinPos] = useState<SelectedPinScreenPosition | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [mapResetKey, setMapResetKey] = useState(0);
  const [safeInsets, setSafeInsets] = useState<MapSafeInsets>(() =>
    computeDefaultSafeInsets(
      typeof window !== "undefined" ? window.innerWidth : 1024,
      typeof window !== "undefined" ? window.innerHeight : 768,
    ),
  );
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [userLocation, setUserLocation] = useState<MapUserLocation | null>(() => {
    const saved = readStoredUserLocation();
    return saved
      ? {
          lat: saved.lat,
          lng: saved.lng,
          label: saved.label,
          approximate: Boolean(saved.approximate || saved.source === "ip"),
          ...(saved.accuracyMeters !== undefined ? { accuracyMeters: saved.accuracyMeters } : {}),
        }
      : null;
  });
  const [locatingUser, setLocatingUser] = useState(false);
  const locatingUserRef = useRef(false);
  const focusSeqRef = useRef(0);
  const lastFocusedKey = useRef<string>("");
  const isList = search.view === "list";
  const maxPrice = search.max ?? PRICE_CAP;
  const selectedAmenities = search.amenities ?? EMPTY_STRINGS;
  const selectedFeatures = search.features ?? EMPTY_STRINGS;
  const activeFilterCount =
    (search.max ? 1 : 0) + selectedAmenities.length + selectedFeatures.length;
  const hasActiveSearchOrFilters = Boolean(
    search.cat ||
    search.q?.trim() ||
    search.geo ||
    search.max ||
    (search.guests && search.guests > 1) ||
    (search.adults && search.adults > 1) ||
    (search.children && search.children > 0) ||
    (search.infants && search.infants > 0) ||
    search.from ||
    search.to ||
    selectedAmenities.length > 0 ||
    selectedFeatures.length > 0,
  );

  const handleSelectedPinPosition = useCallback((next: SelectedPinScreenPosition | null) => {
    setSelectedPinPos((prev) => {
      if (prev === null && next === null) return prev;
      if (
        prev &&
        next &&
        prev.id === next.id &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.viewportWidth === next.viewportWidth &&
        prev.viewportHeight === next.viewportHeight
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const measureSafeInsets = useCallback(() => {
    if (typeof window === "undefined") return;
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    const headerRect = headerRef.current?.getBoundingClientRect();
    const switcherRect = switcherRef.current?.getBoundingClientRect();
    const headerBottom = headerRect && headerRect.height > 0 ? headerRect.bottom : undefined;
    const bottomClearance =
      switcherRect && switcherRect.height > 0 ? Math.max(0, vh - switcherRect.top) : undefined;
    const next = computeDefaultSafeInsets(vw, vh, headerBottom, bottomClearance);
    setSafeInsets((prev) =>
      prev.top === next.top &&
      prev.bottom === next.bottom &&
      prev.left === next.left &&
      prev.right === next.right
        ? prev
        : next,
    );
  }, []);

  useEffect(() => {
    measureSafeInsets();
    const raf = window.requestAnimationFrame(measureSafeInsets);
    const observers: ResizeObserver[] = [];
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measureSafeInsets);
      if (headerRef.current) ro.observe(headerRef.current);
      if (switcherRef.current) ro.observe(switcherRef.current);
      observers.push(ro);
    }
    let orientationTimer: number | null = null;
    const onOrientation = () => {
      if (orientationTimer !== null) window.clearTimeout(orientationTimer);
      orientationTimer = window.setTimeout(() => {
        orientationTimer = null;
        measureSafeInsets();
      }, 200);
    };
    window.addEventListener("resize", measureSafeInsets, { passive: true });
    window.addEventListener("orientationchange", onOrientation);
    return () => {
      window.cancelAnimationFrame(raf);
      if (orientationTimer !== null) window.clearTimeout(orientationTimer);
      observers.forEach((ro) => ro.disconnect());
      window.removeEventListener("resize", measureSafeInsets);
      window.removeEventListener("orientationchange", onOrientation);
    };
  }, [measureSafeInsets, isList]);

  useEffect(() => {
    if (!selectedId || isList) {
      setSelectedPinPos(null);
    }
  }, [selectedId, isList]);

  const regionName = (id: string) => app.regions.find((r) => r.id === id)?.name ?? "";
  const setSearch = useCallback(
    (patch: Parameters<typeof mergeSearch>[1]) => {
      void navigate({ to: "/", search: (prev) => mergeSearch(prev, patch), replace: true });
    },
    [navigate],
  );

  const retryCatalogLoad = useCallback(() => {
    void refreshFromSupabase();
  }, []);

  const resetAllFilters = useCallback(() => {
    setSelectedId(null);
    setSelectedPinPos(null);
    setFocus(null);
    setUserLocation(null);
    saveStoredUserLocation(null);
    saveActiveSearchContext({});
    lastFocusedKey.current = "";
    setFiltersOpen(false);
    setSearchResetKey((k) => k + 1);
    setMapResetKey((k) => k + 1);
    void navigate({
      to: "/",
      search: isList ? { view: "list" } : {},
      replace: true,
    });
    if (isSupabaseConfigured()) {
      void refreshFromSupabase();
    }
  }, [isList, navigate]);

  // Persist active search/location context so Listing pages and return links keep selected location
  useEffect(() => {
    saveActiveSearchContext({
      ...(search.q ? { q: search.q } : {}),
      ...(search.geo ? { geo: search.geo } : {}),
      ...(search.radius ? { radius: search.radius } : {}),
      ...(search.from ? { from: search.from } : {}),
      ...(search.to ? { to: search.to } : {}),
      ...(search.guests ? { guests: search.guests } : {}),
      ...(search.adults ? { adults: search.adults } : {}),
      ...(search.children ? { children: search.children } : {}),
      ...(search.infants ? { infants: search.infants } : {}),
      ...(search.view ? { view: search.view } : {}),
      ...(search.cat ? { cat: search.cat } : {}),
    });
  }, [
    search.q,
    search.geo,
    search.radius,
    search.from,
    search.to,
    search.guests,
    search.adults,
    search.children,
    search.infants,
    search.view,
    search.cat,
  ]);

  const toggleFilterItem = (key: "amenities" | "features", item: string) => {
    const current = key === "amenities" ? selectedAmenities : selectedFeatures;
    const next = current.includes(item) ? current.filter((x) => x !== item) : [...current, item];
    setSearch({ [key]: next });
  };

  const disabledRegions = useMemo(
    () => app.regions.filter((r) => !r.enabled).map((r) => r.id),
    [app.regions],
  );

  const activeLocation = useMemo(() => {
    if (!geoIndex || (!search.geo && !search.q?.trim())) return null;
    return resolveLocationTarget(geoIndex, {
      geoCode: search.geo,
      query: search.q,
      disabledRegions,
    });
  }, [geoIndex, search.geo, search.q, disabledRegions]);

  const activeRadiusKm = useMemo(() => {
    if (!activeLocation || activeLocation.kind !== "settlement") return 0;
    return search.radius ?? defaultRadiusForSettlement(activeLocation.type);
  }, [activeLocation, search.radius]);

  // Automatically fly the Leaflet map to the resolved settlement or oblast
  useEffect(() => {
    if (!activeLocation) {
      lastFocusedKey.current = "";
      setFocus(null);
      return;
    }
    const focusKey = `${activeLocation.code}:${activeRadiusKm}`;
    if (lastFocusedKey.current === focusKey) return;
    lastFocusedKey.current = focusKey;
    const baseZoom = defaultZoomForTarget(activeLocation);
    const adjustedZoom =
      activeLocation.kind === "settlement" && activeRadiusKm >= 40
        ? Math.min(baseZoom, 10)
        : activeLocation.kind === "settlement" && activeRadiusKm >= 25
          ? Math.min(baseZoom, 10.75)
          : baseZoom;
    setFocus({
      lat: activeLocation.lat,
      lng: activeLocation.lng,
      zoom: adjustedZoom,
      key: Date.now(),
    });
  }, [activeLocation, activeRadiusKm]);

  const nearbySettlements = useMemo(() => {
    if (!geoIndex || !activeLocation || activeLocation.kind !== "settlement") return [];
    return findNearbySettlements(geoIndex, activeLocation.lat, activeLocation.lng, {
      radiusKm: 30,
      limit: 6,
      excludeCode: activeLocation.code,
      disabledRegions,
    });
  }, [geoIndex, activeLocation, disabledRegions]);

  const selectedMapPlace: MapSelectedPlace | null = useMemo(() => {
    if (!activeLocation || activeLocation.kind !== "settlement") return null;
    const prefix = activeLocation.type ? `${settlementShortType(activeLocation.type)} ` : "";
    return {
      name: `${prefix}${activeLocation.name}`,
      subtitle: activeLocation.subtitle,
      lat: activeLocation.lat,
      lng: activeLocation.lng,
      radiusKm: activeRadiusKm,
    };
  }, [activeLocation, activeRadiusKm]);

  const session = useAuthSession();
  const showDemo = false;
  const allowTest = canUseTestMode(app, session);

  const visibleCatalogListings = useMemo(
    () =>
      app.listings.filter((l) =>
        isVisibleToTravelers(l, app.disabledCategories, disabledRegions, showDemo, allowTest),
      ),
    [app.listings, app.disabledCategories, disabledRegions, showDemo, allowTest],
  );

  const results = useMemo(() => {
    const rawNeedle = (search.q ?? "").replace(/область/gi, "").trim();
    const foldedNeedle = rawNeedle ? foldCyrillic(rawNeedle) : "";
    const activeNameFold = activeLocation ? foldCyrillic(activeLocation.name) : "";

    return visibleCatalogListings.filter((l) => {
      if (search.cat && l.category !== search.cat) return false;
      if (search.max && l.price > search.max) return false;
      if (search.guests && l.guests < search.guests) return false;
      if (selectedAmenities.length && !selectedAmenities.every((a) => l.amenities.includes(a)))
        return false;
      if (selectedFeatures.length && !selectedFeatures.every((f) => l.features.includes(f)))
        return false;
      if (
        search.from &&
        search.to &&
        bookingIssue(
          l,
          getLockedBookingsForAvailability(l.id, app.bookings),
          search.from,
          search.to,
          search.guests ?? 1,
        )
      )
        return false;

      if (activeLocation) {
        if (activeLocation.kind === "region") {
          return l.region === activeLocation.regionId;
        }
        const sameCity =
          foldCyrillic(l.city) === activeNameFold && l.region === activeLocation.regionId;
        if (sameCity) return true;
        const dist = haversineKm(activeLocation.lat, activeLocation.lng, l.lat, l.lng);
        return dist <= activeRadiusKm;
      }

      if (foldedNeedle) {
        const region = foldCyrillic(app.regions.find((r) => r.id === l.region)?.name ?? "");
        const featuresText = foldCyrillic(l.features.join(" "));
        if (
          !foldCyrillic(l.city).includes(foldedNeedle) &&
          !region.includes(foldedNeedle) &&
          !foldCyrillic(l.title).includes(foldedNeedle) &&
          !foldCyrillic(l.address).includes(foldedNeedle) &&
          !featuresText.includes(foldedNeedle)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    visibleCatalogListings,
    app.bookings,
    app.regions,
    search,
    selectedAmenities,
    selectedFeatures,
    activeLocation,
    activeRadiusKm,
    locks,
  ]);

  const isWaitingForInitialSupabaseLoad =
    isSupabaseConfigured() &&
    import.meta.env.MODE !== "test" &&
    catalogSync.lastLoadedAt === null &&
    catalogSync.status !== "error";
  const isInitialLoading =
    (catalogSync.status === "loading" && catalogSync.lastLoadedAt === null) ||
    isWaitingForInitialSupabaseLoad;
  const isBlockingError =
    catalogSync.status === "error" &&
    (catalogSync.lastLoadedAt === null || visibleCatalogListings.length === 0);
  const displayedListings = isInitialLoading || isBlockingError ? [] : results;
  const selected = displayedListings.find((l) => l.id === selectedId) ?? null;
  const derivedAdults = search.adults ?? search.guests ?? 1;
  const derivedChildren = search.children ?? 0;
  const derivedInfants = search.infants ?? 0;
  const value: SearchValue = {
    q: search.q ?? "",
    geo: search.geo ?? "",
    from: search.from ?? "",
    to: search.to ?? "",
    adults: derivedAdults,
    children: derivedChildren,
    infants: derivedInfants,
    guests: derivedAdults + derivedChildren,
  };

  const onSearch = (v: SearchValue) => {
    setSearch({
      q: v.q,
      geo: v.geo ?? "",
      radius: 0,
      from: v.from,
      to: v.to,
      adults: v.adults,
      children: v.children,
      infants: v.infants,
      guests: v.adults + v.children,
    });
    setSelectedId(null);
  };

  const selectNearby = (s: GeoSettlement) => {
    setSelectedId(null);
    setSearch({ q: s.name, geo: s.code, radius: 0 });
  };

  const locateUser = useCallback(() => {
    if (locatingUserRef.current) return;
    locatingUserRef.current = true;
    setLocatingUser(true);
    const toastId = toast.loading(GEOLOCATION_MESSAGES.detecting);

    void (async () => {
      const gpsRes = await detectUserLocationAndSettlement({ geoIndex, disabledRegions });
      let res = gpsRes;
      if (!res.ok) {
        const ipRes = await detectApproximateLocationByIp({ geoIndex, disabledRegions });
        if (ipRes.ok) {
          res = ipRes;
        } else {
          toast.error(
            gpsRes.blockedByPolicy ? GEOLOCATION_MESSAGES.policyBlocked : gpsRes.message,
            { id: toastId },
          );
          return;
        }
      }

      const { location, approximate } = res;
      setUserLocation({
        lat: location.lat,
        lng: location.lng,
        label: location.label,
        approximate,
        ...(location.accuracyMeters !== undefined
          ? { accuracyMeters: location.accuracyMeters }
          : {}),
      });
      setSelectedId(null);

      // Center map on the real/fallback coordinates without overwriting the user's selected city/settlement
      focusSeqRef.current += 1;
      const exactZoom =
        location.accuracyMeters !== undefined && location.accuracyMeters <= 1000 ? 13 : 12;
      setFocus({
        lat: location.lat,
        lng: location.lng,
        zoom: approximate ? 10 : exactZoom,
        key: Date.now() + focusSeqRef.current,
      });

      if (approximate) {
        toast.info(GEOLOCATION_MESSAGES.ipFallback, {
          id: toastId,
          description:
            !gpsRes.ok && gpsRes.reason === "permission_denied" && !gpsRes.blockedByPolicy
              ? GEOLOCATION_MESSAGES.permissionDenied
              : undefined,
        });
      } else {
        toast.success(GEOLOCATION_MESSAGES.detected, { id: toastId });
      }
    })().finally(() => {
      locatingUserRef.current = false;
      setLocatingUser(false);
    });
  }, [geoIndex, disabledRegions]);

  const { t } = useI18n();
  const enabledCategories = CATEGORIES.filter((c) => !app.disabledCategories.includes(c.id));
  const chip =
    "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors lg:h-9 lg:px-3.5";

  const territoryLabel = activeLocation
    ? activeLocation.kind === "settlement"
      ? `${activeLocation.type ? `${settlementShortType(activeLocation.type)} ` : ""}${activeLocation.name} · ${activeRadiusKm} км`
      : activeLocation.name
    : "Україна";

  return (
    <div className={cn("relative bg-background", isList ? "min-h-dvh" : "h-dvh overflow-hidden")}>
      <h1 className="sr-only">
        ROVVELA — квартири, будинки, котеджі, хостели, глемпінги, кемпінги та стоянки для автодомів на карті України
      </h1>
      {!isList && (
        <ExploreMap
          listings={displayedListings}
          selectedId={selectedId}
          favorites={app.favorites}
          focus={focus}
          selectedPlace={selectedMapPlace}
          userLocation={userLocation}
          locatingUser={locatingUser}
          safeInsets={safeInsets}
          resetViewKey={mapResetKey}
          onSelect={setSelectedId}
          onLocateUser={locateUser}
          onSelectedPinPosition={handleSelectedPinPosition}
        />
      )}

      <header
        ref={headerRef}
        className={cn(
          "pointer-events-none inset-x-0 top-0 z-40 px-3 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] sm:px-5",
          isList ? "sticky border-b bg-background/85 pb-3 backdrop-blur-xl" : "absolute",
        )}
      >
        <div className="relative z-30 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-3 md:grid-cols-[auto_minmax(0,1fr)_auto_auto] [&>*]:pointer-events-auto">
          <div className="glass flex h-11 items-center rounded-full pl-1.5 pr-4 lg:h-12">
            <Logo sub="TRAVEL" />
          </div>
          <div className="order-last col-span-3 min-w-0 md:order-none md:col-span-1 md:mx-auto md:w-full md:max-w-xl lg:max-w-2xl">
            <SearchBar
              value={value}
              onSubmit={onSearch}
              today={hydrated ? toISODate(new Date()) : ""}
              resetKey={searchResetKey}
            />
          </div>
          <Link
            to="/about"
            data-testid="nav-about-link"
            className="glass col-start-2 row-start-1 flex h-11 shrink-0 items-center justify-self-center whitespace-nowrap rounded-full px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-card sm:px-4 md:col-start-3 md:row-start-1 lg:h-12 lg:px-5"
          >
            Про нас
          </Link>
          <div className="glass col-start-3 row-start-1 flex h-11 items-center gap-1 justify-self-end rounded-full px-1 md:col-start-4 lg:h-12 lg:px-1.5">
            <span className="hidden items-center gap-0.5 lg:flex">
              <TravelNavLinks />
            </span>
            <RoleMenu compact className="h-9 border-0 bg-transparent shadow-none" />
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2 [&>*]:pointer-events-auto">
          <div
            className="glass-soft no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-full p-1"
            role="tablist"
            aria-label="Категорії"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!search.cat}
              onClick={() => setSearch({ cat: "" })}
              className={cn(
                chip,
                !search.cat ? "bg-forest-deep text-ink-foreground shadow-xs" : "hover:bg-white/60",
              )}
            >
              <LayoutGrid className="size-3.5" />
              {t("common.all")}
            </button>
            {enabledCategories.map((c) => {
              const on = search.cat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setSearch({ cat: on ? "" : c.id })}
                  className={cn(
                    chip,
                    on ? "bg-forest-deep text-ink-foreground shadow-xs" : "hover:bg-white/60",
                  )}
                >
                  <CategoryIcon id={c.id} className="size-3.5" />
                  {c.plural}
                </button>
              );
            })}
          </div>
          <PWAInstallButton
            compact
            className="glass h-10 rounded-full border-emerald-700/20 bg-white/90 px-2.5 text-[#0F4C45] shadow-xs hover:bg-white md:hidden"
          />
          <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                data-testid="filters-popover-trigger"
                className={cn(
                  "glass flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all hover:bg-white/75 sm:text-sm lg:h-11 lg:px-4",
                  activeFilterCount > 0 && "border-ember ring-1 ring-ember/40",
                )}
              >
                <SlidersHorizontal className="size-3.5" />
                <span className="hidden sm:inline">
                  {activeFilterCount > 0
                    ? selectedAmenities.length === 0 && selectedFeatures.length === 0 && search.max
                      ? `до ${money(search.max)}`
                      : `${t("home.filters")} (${activeFilterCount})`
                    : t("home.filters")}
                </span>
                <span className="sr-only sm:hidden">{t("home.filters")}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={10}
              className="glass-sheet max-h-[75dvh] w-[min(calc(100vw-1.5rem),22rem)] overflow-y-auto rounded-2xl border-white/75 sm:w-80"
            >
              <div className="mb-4 border-b pb-3" data-testid="filters-category-group">
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">
                  Категорія житла
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={!search.cat}
                    onClick={() => setSearch({ cat: "" })}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm transition-colors sm:px-2.5 sm:py-1 sm:text-xs",
                      !search.cat
                        ? "border-forest-deep bg-forest-deep text-ink-foreground"
                        : "bg-background hover:bg-accent",
                    )}
                  >
                    {t("common.all")}
                  </button>
                  {enabledCategories.map((c) => {
                    const on = search.cat === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        data-testid={`filter-cat-${c.id}`}
                        onClick={() => setSearch({ cat: on ? "" : c.id })}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-colors sm:px-2.5 sm:py-1 sm:text-xs",
                          on
                            ? "border-forest-deep bg-forest-deep text-ink-foreground"
                            : "bg-background hover:bg-accent",
                        )}
                      >
                        <CategoryIcon id={c.id} className="size-3.5 shrink-0 sm:size-3" />
                        {c.plural}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-base font-medium sm:text-sm">Ціна за ніч</p>
              <p className="tabular mt-1 text-2xl font-display font-semibold">
                {maxPrice >= PRICE_CAP ? "Будь-яка" : `до ${money(maxPrice)}`}
              </p>
              <Slider
                className="mt-4"
                min={200}
                max={PRICE_CAP}
                step={100}
                value={[maxPrice]}
                aria-label="Максимальна ціна"
                onValueChange={(v) =>
                  setSearch({ max: (v[0] ?? PRICE_CAP) >= PRICE_CAP ? 0 : (v[0] ?? 0) })
                }
              />
              <div className="mt-2 flex justify-between text-[13.5px] text-muted-foreground sm:text-xs">
                <span>200 ₴</span>
                <span>7 000 ₴+</span>
              </div>

              <div className="mt-4 border-t pt-3">
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">
                  Зручності
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FILTER_AMENITIES.map((a) => {
                    const on = selectedAmenities.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleFilterItem("amenities", a)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-sm transition-colors sm:px-2.5 sm:py-1 sm:text-xs",
                          on
                            ? "border-forest-deep bg-forest-deep text-ink-foreground"
                            : "bg-background hover:bg-accent",
                        )}
                      >
                        {AMENITY_LABELS[a] ?? a}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 border-t pt-3">
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">
                  Особливості
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FILTER_FEATURES.map((f) => {
                    const on = selectedFeatures.includes(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleFilterItem("features", f)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-sm transition-colors sm:px-2.5 sm:py-1 sm:text-xs",
                          on
                            ? "border-forest-deep bg-forest-deep text-ink-foreground"
                            : "bg-background hover:bg-accent",
                        )}
                      >
                        {f}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                data-testid="popover-reset-filters"
                className="mt-4 w-full"
                onClick={resetAllFilters}
              >
                Скинути фільтри
              </Button>
            </PopoverContent>
          </Popover>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 [&>*]:pointer-events-auto">
          <span className="glass-soft inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13.5px] font-medium text-neutral-900 sm:text-xs">
            <MapPin className="size-3.5 shrink-0 text-[#0F4C45] sm:size-3" />
            <span>
              {territoryLabel} ·{" "}
              <span data-testid="result-count">
                {isInitialLoading
                  ? "завантаження…"
                  : isBlockingError
                    ? "помилка завантаження"
                    : plural(displayedListings.length, "об'єкт", "об'єкти", "об'єктів")}
              </span>
            </span>
          </span>
          {catalogSync.status === "error" && !isBlockingError && (
            <button
              type="button"
              onClick={retryCatalogLoad}
              className="glass inline-flex items-center gap-1.5 rounded-full border border-destructive/30 px-3 py-1 text-[13.5px] font-medium text-destructive transition-colors hover:bg-card sm:text-xs"
            >
              <RefreshCw className="size-3.5 sm:size-3" />
              Оновити каталог
            </button>
          )}

          {activeLocation && activeLocation.kind === "settlement" && (
            <div className="glass no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full px-2.5 py-1 text-[13px] sm:px-2 sm:text-xs">
              <span className="hidden shrink-0 text-muted-foreground sm:inline">
                {activeLocation.subtitle} ·
              </span>
              {[15, 30, 50].map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setSearch({ radius: km })}
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-medium transition-colors sm:px-2 sm:text-[11px]",
                    activeRadiusKm === km
                      ? "bg-forest-deep text-ink-foreground"
                      : "hover:bg-accent",
                  )}
                >
                  {km} км
                </button>
              ))}
              {nearbySettlements.length > 0 && (
                <>
                  <span className="mx-0.5 shrink-0 text-muted-foreground">Поруч:</span>
                  {nearbySettlements.slice(0, 4).map(({ settlement, distanceKm }) => (
                    <button
                      key={settlement.code}
                      type="button"
                      onClick={() => selectNearby(settlement)}
                      className="shrink-0 rounded-full border border-foreground/15 bg-card/70 px-2.5 py-0.5 text-[13px] transition-colors hover:bg-accent sm:px-2 sm:text-[11px]"
                    >
                      {settlement.name} ({distanceKm} км)
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {isList && (
        <main className="mx-auto max-w-7xl px-3 pb-28 pt-5 sm:px-5">
          {isInitialLoading ? (
            <div
              data-testid="catalog-loading-state"
              role="status"
              aria-live="polite"
              className="flex min-h-[42vh] flex-col items-center justify-center gap-3 rounded-2xl border bg-card/60 p-8 text-center"
            >
              <Loader2 className="size-7 animate-spin text-primary" />
              <p className="text-sm font-medium text-foreground">Завантаження об&apos;єктів…</p>
            </div>
          ) : isBlockingError ? (
            <Empty
              title="Не вдалося завантажити об'єкти"
              text={
                catalogSync.error ??
                "Помилка з'єднання з базою даних. Перевірте інтернет-з'єднання та спробуйте ще раз."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    data-testid="catalog-retry-button"
                    variant="default"
                    disabled={catalogSync.refreshing}
                    onClick={retryCatalogLoad}
                  >
                    <RefreshCw
                      className={cn("mr-1.5 size-4", catalogSync.refreshing && "animate-spin")}
                    />
                    Спробувати ще раз
                  </Button>
                  {hasActiveSearchOrFilters && (
                    <Button
                      variant="outline"
                      data-testid="list-reset-filters"
                      onClick={resetAllFilters}
                    >
                      Скинути фільтри
                    </Button>
                  )}
                </div>
              }
            />
          ) : displayedListings.length === 0 && !hasActiveSearchOrFilters ? (
            <Empty
              title="Поки що немає об'єктів"
              text="Перші реальні об'єкти з'являться тут автоматично, щойно власники опублікують їх на платформі ROVVELA."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button asChild>
                    <Link to="/host/add">Додати перший об&apos;єкт</Link>
                  </Button>
                  <Button
                    variant="outline"
                    data-testid="catalog-refresh-button"
                    disabled={catalogSync.refreshing}
                    onClick={retryCatalogLoad}
                  >
                    <RefreshCw
                      className={cn("mr-1.5 size-4", catalogSync.refreshing && "animate-spin")}
                    />
                    Оновити список
                  </Button>
                </div>
              }
            />
          ) : displayedListings.length === 0 ? (
            <Empty
              title="Нічого не знайдено"
              text={
                activeLocation && activeLocation.kind === "settlement"
                  ? `У межах ${activeRadiusKm} км від «${activeLocation.name}» (${activeLocation.subtitle}) поки немає опублікованих об'єктів. Розширте радіус або оберіть сусідній населений пункт.`
                  : "Спробуйте іншу категорію, вищу ціну або інше місце."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {activeLocation &&
                    activeLocation.kind === "settlement" &&
                    activeRadiusKm < 50 && (
                      <Button variant="default" onClick={() => setSearch({ radius: 50 })}>
                        Розширити до 50 км
                      </Button>
                    )}
                  {nearbySettlements.slice(0, 3).map(({ settlement, distanceKm }) => (
                    <Button
                      key={settlement.code}
                      variant="outline"
                      size="sm"
                      onClick={() => selectNearby(settlement)}
                    >
                      {settlement.name} ({distanceKm} км)
                    </Button>
                  ))}
                  <Button
                    variant="outline"
                    data-testid="list-reset-filters"
                    onClick={resetAllFilters}
                  >
                    Скинути фільтри
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayedListings.map((l, i) => (
                <ListingCard key={l.id} listing={l} eager={i < 4} />
              ))}
            </div>
          )}
        </main>
      )}

      {!isList && selected && (
        <SelectedCard
          listing={selected}
          region={regionName(selected.region)}
          pinPosition={selectedPinPos}
          safeInsets={safeInsets}
          onClose={() => setSelectedId(null)}
        />
      )}

      {!isList && isInitialLoading && (
        <div
          data-testid="map-loading-overlay"
          role="status"
          aria-live="polite"
          className="glass absolute left-1/2 top-1/2 z-10 flex w-[min(90vw,18rem)] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2.5 rounded-xl px-5 py-4 text-center"
        >
          <Loader2 className="size-4 animate-spin text-primary" />
          <p className="text-sm font-medium">Завантаження об&apos;єктів…</p>
        </div>
      )}

      {!isList && isBlockingError && (
        <div
          data-testid="map-error-overlay"
          role="alert"
          className="glass absolute left-1/2 top-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl p-5 text-center"
        >
          <div className="mx-auto mb-2 grid size-9 place-items-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="size-4" />
          </div>
          <p className="font-medium">Не вдалося завантажити об&apos;єкти</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {catalogSync.error ??
              "Помилка з'єднання з базою даних. Перевірте інтернет та спробуйте ще раз."}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              data-testid="map-retry-button"
              disabled={catalogSync.refreshing}
              onClick={retryCatalogLoad}
            >
              <RefreshCw
                className={cn("mr-1.5 size-3.5", catalogSync.refreshing && "animate-spin")}
              />
              Спробувати ще раз
            </Button>
            {hasActiveSearchOrFilters && (
              <Button
                variant="outline"
                size="sm"
                data-testid="map-reset-filters"
                onClick={resetAllFilters}
              >
                Скинути фільтри
              </Button>
            )}
          </div>
        </div>
      )}

      {!isList &&
        !isInitialLoading &&
        !isBlockingError &&
        !(catalogSync.refreshing && visibleCatalogListings.length === 0) &&
        displayedListings.length === 0 &&
        hasActiveSearchOrFilters && (
          <div
            data-testid="map-empty-overlay"
            className="glass absolute left-1/2 top-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl p-5 text-center"
          >
            <p className="font-medium">
              {activeLocation
                ? `У районі «${activeLocation.name}» об'єктів поки немає`
                : "За цими умовами об'єктів немає"}
            </p>
            {activeLocation && activeLocation.kind === "settlement" && (
              <p className="mt-1 text-xs text-muted-foreground">{activeLocation.subtitle}</p>
            )}
            {nearbySettlements.length > 0 && (
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                  Близлежащі населені пункти:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {nearbySettlements.slice(0, 5).map(({ settlement, distanceKm }) => (
                    <button
                      key={settlement.code}
                      type="button"
                      onClick={() => selectNearby(settlement)}
                      className="rounded-full border bg-card/80 px-2.5 py-1 text-xs transition-colors hover:bg-accent"
                    >
                      {settlement.name} · {distanceKm} км
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {activeLocation && activeLocation.kind === "settlement" && activeRadiusKm < 50 && (
                <Button size="sm" onClick={() => setSearch({ radius: 50 })}>
                  Показати в межах 50 км
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                data-testid="map-reset-filters"
                onClick={resetAllFilters}
              >
                Скинути фільтри
              </Button>
            </div>
          </div>
        )}

      <div
        ref={switcherRef}
        className="glass-ink fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full p-1"
        role="group"
        aria-label="Вигляд"
      >
        <button
          type="button"
          aria-pressed={!isList}
          onClick={() => setSearch({ view: undefined })}
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-full px-4 text-[15px] font-medium transition-colors sm:h-9 sm:text-sm",
            !isList
              ? "bg-ember text-ember-foreground"
              : "text-ink-foreground/80 hover:text-ink-foreground",
          )}
        >
          <MapIcon className="size-4" /> Карта
        </button>
        <button
          type="button"
          aria-pressed={isList}
          onClick={() => setSearch({ view: "list" })}
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-full px-4 text-[15px] font-medium transition-colors sm:h-9 sm:text-sm",
            isList
              ? "bg-ember text-ember-foreground"
              : "text-ink-foreground/80 hover:text-ink-foreground",
          )}
        >
          <List className="size-4" /> Список
        </button>
      </div>
    </div>
  );
}
