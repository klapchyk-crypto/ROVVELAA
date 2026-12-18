import { DEFAULT_LEGAL_DOCS } from "./legal-defaults";
import type { AppState, Region, Settings } from "./types";

/** Increment when the persisted state shape changes. */
export const STATE_VERSION = 5;

/**
 * Legacy demo listing IDs from pre-launch prototypes.
 * Used exclusively to purge stale demo IDs from browser storage and ignore
 * any unpurged legacy demo rows returned from older database snapshots.
 */
export const LEGACY_DEMO_LISTING_IDS = new Set([
  "l-1",
  "l-2",
  "l-3",
  "l-4",
  "l-5",
  "l-6",
  "l-7",
  "l-8",
  "l-9",
  "l-10",
  "l-11",
  "l-12",
  "l-13",
  "l-14",
  "l-15",
  "l-16",
  "l-17",
  "l-18",
  "l-19",
  "l-20",
  "l-21",
  "l-22",
  "l-23",
  "l-24",
]);

export function isLegacyDemoListingId(id: string): boolean {
  return LEGACY_DEMO_LISTING_IDS.has(id);
}

export function isDemoEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith("@demo.rovela.example");
}

/** Real Ukrainian oblasts and major settlements for search & listing location metadata. */
export const PLACES: {
  id: string;
  region: string;
  cities: { name: string; lat: number; lng: number }[];
}[] = [
  {
    id: "if",
    region: "Івано-Франківська",
    cities: [
      { name: "Яремче", lat: 48.452, lng: 24.554 },
      { name: "Поляниця", lat: 48.359, lng: 24.414 },
      { name: "Верховина", lat: 48.152, lng: 24.828 },
      { name: "Ворохта", lat: 48.288, lng: 24.565 },
    ],
  },
  {
    id: "zk",
    region: "Закарпатська",
    cities: [
      { name: "Пилипець", lat: 48.67, lng: 23.337 },
      { name: "Синевир", lat: 48.504, lng: 23.621 },
      { name: "Мукачево", lat: 48.442, lng: 22.718 },
      { name: "Ясіня", lat: 48.268, lng: 24.355 },
    ],
  },
  {
    id: "lv",
    region: "Львівська",
    cities: [
      { name: "Львів", lat: 49.841, lng: 24.031 },
      { name: "Славське", lat: 48.847, lng: 23.45 },
      { name: "Східниця", lat: 49.23, lng: 23.347 },
    ],
  },
  {
    id: "kv",
    region: "Київська",
    cities: [
      { name: "Київ", lat: 50.45, lng: 30.523 },
      { name: "Вишгород", lat: 50.586, lng: 30.486 },
      { name: "Богуслав", lat: 49.546, lng: 30.873 },
    ],
  },
  {
    id: "od",
    region: "Одеська",
    cities: [
      { name: "Одеса", lat: 46.482, lng: 30.723 },
      { name: "Затока", lat: 46.067, lng: 30.456 },
      { name: "Вилкове", lat: 45.399, lng: 29.593 },
    ],
  },
  {
    id: "vl",
    region: "Волинська",
    cities: [
      { name: "Шацьк", lat: 51.49, lng: 23.93 },
      { name: "Світязь", lat: 51.479, lng: 23.854 },
    ],
  },
  {
    id: "km",
    region: "Хмельницька",
    cities: [
      { name: "Бакота", lat: 48.587, lng: 26.999 },
      { name: "Кам'янець-Подільський", lat: 48.68, lng: 26.585 },
    ],
  },
  {
    id: "cv",
    region: "Чернівецька",
    cities: [
      { name: "Мигове", lat: 48.133, lng: 25.35 },
      { name: "Чернівці", lat: 48.291, lng: 25.935 },
    ],
  },
  {
    id: "ck",
    region: "Черкаська",
    cities: [
      { name: "Канів", lat: 49.752, lng: 31.456 },
      { name: "Буки", lat: 49.095, lng: 30.402 },
    ],
  },
  {
    id: "pl",
    region: "Полтавська",
    cities: [
      { name: "Миргород", lat: 49.965, lng: 33.611 },
      { name: "Опішня", lat: 49.957, lng: 34.611 },
    ],
  },
  {
    id: "dp",
    region: "Дніпропетровська",
    cities: [{ name: "Дніпро", lat: 48.464, lng: 35.046 }],
  },
  {
    id: "kh",
    region: "Харківська",
    cities: [
      { name: "Харків", lat: 49.993, lng: 36.23 },
      { name: "Коропове", lat: 49.591, lng: 36.338 },
    ],
  },
  {
    id: "vn",
    region: "Вінницька",
    cities: [{ name: "Вінниця", lat: 49.233, lng: 28.468 }],
  },
  {
    id: "tr",
    region: "Тернопільська",
    cities: [{ name: "Заліщики", lat: 48.64, lng: 25.736 }],
  },
  {
    id: "cn",
    region: "Чернігівська",
    cities: [{ name: "Чернігів", lat: 51.498, lng: 31.289 }],
  },
];

export const DEFAULT_REGIONS: Region[] = PLACES.map((p) => ({
  id: p.id,
  name: p.region,
  enabled: true,
  cities: p.cities.map((c) => c.name),
}));

export const DEFAULT_SETTINGS: Settings = {
  platformName: "ROVVELA",
  supportEmail: "support@rovvela.com",
  defaultCurrency: "UAH",
  commissionPct: 10,
  providerFeePct: 0,
  categoryCommissions: {},
  premoderation: false,
  minPhotos: 3,
  maxPhotos: 10,
  minDescription: 60,
  moderationSlaHours: 24,
  autoFlagComplaints: true,
  notifyNewListing: true,
  notifyComplaint: true,
  notifyPayout: false,
  notifyDigest: true,
  showDemoListings: false,
  testModeEnabled: true,
  livePaymentsEnabled: false,
  commissionDueDays: 14,
  overdueRestrictionDays: 14,
  stayConfirmationWindowDays: 5,
  hostCommissionOnlinePayEnabled: false,
  operatorLegalName: "ROVVELA",
  operatorStatus: "Онлайн-платформа бронювання житла та кемпінгів",
  operatorEdrpou: "",
  operatorAddress: "Україна",
  operatorContactEmail: "support@rovvela.com",
};

/**
 * Returns a clean-slate production AppState with zero demo/mock entities.
 * Only real system configuration (regions, legal documents, default platform settings) is included.
 */
export function buildCleanState(): AppState {
  return {
    version: STATE_VERSION,
    role: null,
    settings: { ...DEFAULT_SETTINGS, categoryCommissions: {} },
    disabledCategories: [],
    regions: DEFAULT_REGIONS.map((r) => ({ ...r, cities: [...r.cities] })),
    users: [],
    listings: [],
    bookings: [],
    payments: [],
    payoutRequests: [],
    commissionEntries: [],
    commissionPayments: [],
    commissionRateHistory: [],
    notifications: [],
    legalDocs: DEFAULT_LEGAL_DOCS.map((doc) => ({ ...doc })),
    legalDocVersions: [],
    legalConsents: [],
    reviews: [],
    tickets: [],
    threads: [],
    audit: [],
    notices: [],
    favorites: [],
    draft: null,
  };
}

/** Alias kept for backwards compatibility across imports; always returns clean empty production state. */
export function buildSeed(): AppState {
  return buildCleanState();
}
