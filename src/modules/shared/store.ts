import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import {
  changeUserPasswordWithCurrent,
  getCurrentAuthUser,
  isSupabaseConfigured,
  logOut,
  registerWithEmail,
  reloadCurrentUser,
  resendVerificationEmail,
  sanitizeRegistrableRole,
  sendPasswordReset,
  signInWithApple,
  signInWithEmail,
  signInWithFacebook,
  signInWithGoogle,
  subscribeAuthState,
  updateUserPassword,
  type SelfRegistrableRole,
  type SupabaseAuthUser,
} from "@/lib/supabase";
import {
  dispatchEmailNotification,
  dispatchPushNotification,
  requestAdminManageAction,
  requestInstantBooking,
  requestServerRefund,
  triggerAutomationRunRemote,
} from "@/lib/commercial-client";
import { showBrowserNotification } from "@/lib/pwa";
import { DEMO_ACCOUNT } from "./catalog";
import { addDays, toISODate } from "./format";
import {
  CURRENT_HOST_LEGAL_VERSION,
  CURRENT_LEGAL_VERSION,
  DEFAULT_LEGAL_DOCS,
  getLegalDocList,
  MANDATORY_HOST_SLUGS,
  MANDATORY_REGISTRATION_SLUGS,
} from "./legal-defaults";
import {
  calcFinancialBreakdown,
  calcHostBalances,
  calcPrice,
  calcRefundQuote,
  resolveEffectiveCommissionPct,
  resolveProviderFeePct,
  validatePayoutRequisites,
} from "./pricing";
import {
  ADMIN_PERMISSION_META,
  canActorManageTargetAdmin,
  DECISIONS,
  evaluateListingSafety,
  FULL_ADMIN_PERMISSIONS,
  getRequiredPermissionsForSettingsPatch,
  hasAdminPermission,
  isListingDeleted,
  isPrimaryAdminEmail,
  isPrimaryAdminUser,
  isProtectedPrimaryAdminTarget,
  isVisibleToTravelers,
  normalizeAdminPermissions,
  validateForm,
  type Decision,
} from "./rules";
import {
  bookingIssue,
  computeCheckoutTimestampIso,
  findBookedConflictsInDates,
  hasCheckoutTimePassed,
  hasOpenBookingIssueOrDispute,
  isBookingVerifiedForCommission,
  isValidISODate,
  normalizeCheckOutTime,
  normalizeTimezone,
} from "./booking-rules";
import {
  buildBlocksFromIcsEvents,
  detectIcalSourcePlatform,
  generateIcalExportToken,
  parseIcsEvents,
  validateIcalFeedUrl,
} from "./ical";
import { buildSeed, isDemoEmail, isLegacyDemoListingId, STATE_VERSION } from "./seed";
import { CANONICAL_UKRAINE_REGIONS } from "./ukraine-geo";
import {
  loadAuthenticatedUserData,
  loadPublicCatalog,
  persistAdminDeleteBooking,
  persistAdminDeleteUser,
  persistAdjustCommissionEntry,
  persistAppNotification,
  persistArchiveListing,
  persistAuditOnly,
  persistBookingPaymentConfirmed,
  persistBookingPaymentFailed,
  persistBookingRefundUpdate,
  persistBookingStatus,
  persistCommissionRateChange,
  persistCreateBooking,
  persistCreatePayoutRequest,
  persistDeleteListing,
  persistDraft,
  persistFavorites,
  persistLegalDocumentVersion,
  persistListing,
  persistConfirmCheckIn,
  persistMarkCheckedIn,
  persistNewReview,
  persistNewSettlementClaim,
  persistNewTicket,
  persistNotificationsRead,
  persistOpenBookingDispute,
  persistPaymentStatus,
  persistPayoutRequestDecision,
  persistPlatformSettings,
  persistRecordCommissionPayment,
  persistResolveBookingDispute,
  persistReviewPatch,
  persistSettlementClaimDecision,
  isDedicatedSettlementClaimsTableAvailable,
  persistSetHostBookingRestriction,
  persistSetHostCommissionOverride,
  persistSubmitStayConfirmation,
  persistThreadMessage,
  persistThreadRead,
  persistTicketPatch,
  persistUpdateHostPaymentStatus,
  persistUserFields,
  persistUserLegalConsents,
  subscribeLiveUpdates,
  subscribePublicCatalogUpdates,
} from "./supabase-service";
import type {
  AdminPermissionKey,
  AdminPermissions,
  AppNotification,
  AppState,
  AuditEntry,
  AuthSession,
  Booking,
  BookingDisputeType,
  BookingLifecycleEvent,
  BookingLock,
  BookingStatus,
  CategoryId,
  CommissionAdjustmentRecord,
  CommissionClaimAllocation,
  CommissionClaimStatus,
  CommissionEntry,
  CommissionPayment,
  CommissionPaymentMethod,
  CommissionRateChange,
  CommissionSettlementClaim,
  DirectPaymentMethod,
  Draft,
  HostCheckInStatus,
  HostNotice,
  HostPaymentStatus,
  HostPayoutSettings,
  HostStayConfirmation,
  IcalCalendarBlock,
  IcalFeed,
  IcalSourcePlatform,
  LegalDocSlug,
  LegalDocument,
  LegalDocumentVersion,
  Listing,
  ListingForm,
  ListingStatus,
  OperatorRequisitesSnapshot,
  NotificationPushStatus,
  Payment,
  PayoutRequest,
  PayoutRequestStatus,
  Review,
  Role,
  SeasonalPrice,
  Settings,
  Thread,
  Ticket,
  TicketStatus,
  TravelerCheckInStatus,
  TravelerStayConfirmation,
  User,
  UserLegalConsent,
} from "./types";

export function buildBookingDeepLink(
  role: Role,
  bookingId: string,
  section: "bookings" | "commissions" = "bookings",
): string {
  const encoded = encodeURIComponent(bookingId);
  if (role === "host") {
    return section === "commissions"
      ? `/host/commissions?booking=${encoded}`
      : `/host/bookings?booking=${encoded}`;
  }
  if (role === "admin") {
    return `/control/bookings?booking=${encoded}`;
  }
  return `/account/bookings?booking=${encoded}`;
}

function appendBookingEvent(
  existing: BookingLifecycleEvent[] | undefined,
  event: Omit<BookingLifecycleEvent, "id" | "at">,
  timestamp?: string,
): BookingLifecycleEvent[] {
  const list = Array.isArray(existing) ? existing : [];
  return [
    ...list,
    {
      id: `ev-${Math.random().toString(36).slice(2, 10)}`,
      at: timestamp ?? new Date().toISOString(),
      ...event,
    },
  ];
}

function mergeCanonicalRegions(existing: AppState["regions"]): AppState["regions"] {
  const byId = new Map(existing.map((r) => [r.id, r]));
  const merged = [...existing];
  for (const reg of CANONICAL_UKRAINE_REGIONS) {
    if (!byId.has(reg.id)) {
      merged.push({ id: reg.id, name: reg.name, enabled: true, cities: [] });
    }
  }
  return merged;
}

const KEY = "rovela-next-demo";
const UI_PREFS_KEY = "rovela-ui-prefs";
let seed: AppState | null = null;
let state: AppState | null = null;
let loaded = false;
let liveUnsub: (() => void) | null = null;
let activeLiveChannelKey = "";
let lastAuthSyncKey: string | null = null;
let syncInitialized = false;
let activeAuthUser: SupabaseAuthUser | null = null;
let refreshSeq = 0;
let activeRefreshPromise: Promise<void> | null = null;

const listeners = new Set<() => void>();
const authListeners = new Set<() => void>();
const lockListeners = new Set<() => void>();
const catalogSyncListeners = new Set<() => void>();
const deletedListingIds = new Set<string>();
let saveError: (() => void) | null = null;

export interface CatalogSyncState {
  status: "loading" | "ready" | "error";
  refreshing: boolean;
  error: string | null;
  lastLoadedAt: number | null;
}

const INITIAL_CATALOG_SYNC: CatalogSyncState = {
  status: "ready",
  refreshing: false,
  error: null,
  lastLoadedAt: null,
};

let catalogSyncState: CatalogSyncState = INITIAL_CATALOG_SYNC;

function getInitialCatalogSync(): CatalogSyncState {
  return INITIAL_CATALOG_SYNC;
}

function emitCatalogSync() {
  catalogSyncListeners.forEach((l) => l());
}

function setCatalogSync(next: CatalogSyncState) {
  catalogSyncState = next;
  emitCatalogSync();
}

function isTestEnvironment(): boolean {
  return import.meta.env.MODE === "test";
}

export function canPersistCommercialToLocalStorage(): boolean {
  return isTestEnvironment();
}

const INITIAL_AUTH: AuthSession = {
  authReady: false,
  uid: null,
  email: null,
  emailVerified: false,
  displayName: null,
  photoURL: null,
  isAdmin: false,
  isPrimaryAdmin: false,
  accountRole: null,
  canHost: false,
  isTester: false,
  passwordRecovery: false,
  dbSeeded: null,
  syncing: false,
};

let authSession: AuthSession = INITIAL_AUTH;
let bookingLocks: BookingLock[] = [];

function emitAuth() {
  authListeners.forEach((l) => l());
}

function emitLocks() {
  lockListeners.forEach((l) => l());
}

function emitState() {
  listeners.forEach((l) => l());
}

function getSeed(): AppState {
  if (!seed) seed = buildSeed();
  return seed;
}

function getInitialAuth(): AuthSession {
  return INITIAL_AUTH;
}

const EMPTY_LOCKS: BookingLock[] = [];

function getEmptyLocks(): BookingLock[] {
  return EMPTY_LOCKS;
}

function loadGuestFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { favorites?: unknown };
    if (!Array.isArray(parsed.favorites)) return [];
    const cleaned = parsed.favorites
      .filter((x): x is string => typeof x === "string" && !isLegacyDemoListingId(x))
      .slice(0, 100);
    if (cleaned.length !== parsed.favorites.length) {
      window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ favorites: cleaned }));
    }
    return cleaned;
  } catch {
    return [];
  }
}

function purgeLegacyDemoStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
    for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
      const k = window.localStorage.key(i);
      if (k && /^rovela-.*demo/i.test(k)) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    /* ignore storage cleanup errors */
  }
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
      const k = window.sessionStorage.key(i);
      if (k && /^rovela-.*demo/i.test(k)) {
        window.sessionStorage.removeItem(k);
      }
    }
  } catch {
    /* ignore sessionStorage cleanup errors */
  }
}

function saveGuestFavorites(favorites: string[]) {
  if (typeof window === "undefined") return;
  try {
    const cleaned = favorites.filter((id) => !isLegacyDemoListingId(id)).slice(0, 100);
    window.localStorage.setItem(
      UI_PREFS_KEY,
      JSON.stringify({ favorites: cleaned }),
    );
  } catch {
    saveError?.();
  }
}

function load(): AppState {
  if (isTestEnvironment()) {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed.version === STATE_VERSION) {
          return {
            ...parsed,
            listings: parsed.listings.filter(
              (l) => !isListingDeleted(l) && !deletedListingIds.has(l.id),
            ),
          };
        }
      }
    } catch {
      /* corrupted or unavailable storage: fall back to seed */
    }
    return getSeed();
  }

  // Production launch: purge any legacy demo cache from localStorage/sessionStorage.
  purgeLegacyDemoStorage();
  const base = getSeed();
  const guestFavorites = loadGuestFavorites();
  return guestFavorites.length ? { ...base, favorites: guestFavorites } : base;
}

export function getState(): AppState {
  if (typeof window === "undefined") return getSeed();
  if (!loaded) {
    state = load();
    loaded = true;
  }
  return state ?? getSeed();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function subscribeAuth(cb: () => void) {
  authListeners.add(cb);
  return () => authListeners.delete(cb);
}

function subscribeLocks(cb: () => void) {
  lockListeners.add(cb);
  return () => lockListeners.delete(cb);
}

function subscribeCatalogSync(cb: () => void) {
  catalogSyncListeners.add(cb);
  return () => catalogSyncListeners.delete(cb);
}

export function onSaveError(cb: () => void) {
  saveError = cb;
}

export function setState(fn: (s: AppState) => AppState) {
  state = fn(getState());
  if (typeof window !== "undefined" && isTestEnvironment()) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      saveError?.();
    }
  }
  emitState();
}

/** Whole app state. Server and first client render use deterministic initial seed data. */
export function useApp(): AppState {
  return useSyncExternalStore(subscribe, getState, getSeed);
}

export function useAuthSession(): AuthSession {
  return useSyncExternalStore(subscribeAuth, () => authSession, getInitialAuth);
}

export function getAuthSession(): AuthSession {
  return authSession;
}

export function syncServerAdminAccess(patch: {
  isPrimaryAdmin?: boolean;
  adminPermissions?: AdminPermissions;
}): void {
  if (!authSession.isAdmin) return;
  const nextPrimary =
    typeof patch.isPrimaryAdmin === "boolean"
      ? patch.isPrimaryAdmin
      : Boolean(authSession.isPrimaryAdmin);
  const nextPerms = patch.adminPermissions
    ? normalizeAdminPermissions(patch.adminPermissions, nextPrimary)
    : authSession.adminPermissions;
  const changed =
    authSession.isPrimaryAdmin !== nextPrimary ||
    JSON.stringify(authSession.adminPermissions ?? null) !== JSON.stringify(nextPerms ?? null);
  if (!changed) return;
  authSession = {
    ...authSession,
    isPrimaryAdmin: nextPrimary,
    ...(nextPerms ? { adminPermissions: nextPerms } : {}),
  };
  emitAuth();
}

export function setAuthSessionForTests(patch: Partial<AuthSession>): void {
  if (!isTestEnvironment()) return;
  const merged: AuthSession = { ...authSession, ...patch };
  if (patch.isPrimaryAdmin === undefined) {
    merged.isPrimaryAdmin = Boolean(
      merged.isAdmin && isPrimaryAdminEmail(merged.email),
    );
  }
  if (patch.adminPermissions === undefined && patch.isAdmin === false) {
    delete merged.adminPermissions;
  }
  authSession = merged;
  activeAuthUser = authSession.uid
    ? {
        uid: authSession.uid,
        email: authSession.email,
        emailVerified: authSession.emailVerified,
        displayName: authSession.displayName,
        photoURL: authSession.photoURL,
      }
    : null;
  emitAuth();
}

export function useBookingLocks(): BookingLock[] {
  return useSyncExternalStore(subscribeLocks, () => bookingLocks, getEmptyLocks);
}

export function useCatalogSync(): CatalogSyncState {
  return useSyncExternalStore(subscribeCatalogSync, () => catalogSyncState, getInitialCatalogSync);
}

export function getCatalogSyncState(): CatalogSyncState {
  return catalogSyncState;
}

export function setCatalogSyncForTests(patch: Partial<CatalogSyncState>): void {
  if (!isTestEnvironment()) return;
  setCatalogSync({ ...catalogSyncState, ...patch });
}

export function getLockedBookingsForAvailability(
  listingId: string,
  bookings: Booking[],
  excludeBookingId?: string,
): Pick<Booking, "listingId" | "status" | "from" | "to">[] {
  const fromLocks = bookingLocks
    .filter((lk) => lk.listingId === listingId && (!excludeBookingId || lk.bookingId !== excludeBookingId))
    .map((lk) => ({
      listingId: lk.listingId,
      status: "confirmed" as const,
      from: lk.date,
      to: addDays(lk.date, 1),
    }));
  return [...bookings, ...fromLocks];
}

let testFixtureFactory: (() => AppState) | null = null;

/** Test-only hook registered by src/test/setup.ts; ignored in production/dev builds. */
export function registerTestFixtureFactory(factory: () => AppState) {
  if (!isTestEnvironment()) return;
  testFixtureFactory = factory;
}

export function resetDemo(initialState?: AppState) {
  if (draftSaveTimer) {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = null;
  }
  draftSubmittingInFlight = false;
  seed = initialState
    ? { ...initialState, version: STATE_VERSION }
    : isTestEnvironment() && testFixtureFactory
      ? testFixtureFactory()
      : buildSeed();
  bookingLocks = [];
  deletedListingIds.clear();
  setCatalogSync(INITIAL_CATALOG_SYNC);
  emitLocks();
  setState(() => ({ ...getSeed(), role: initialState?.role ?? getState().role }));
}

// ---------- Supabase Auth & PostgreSQL Lifecycle ----------
function canWriteSupabase(requireSeeded = true): boolean {
  if (typeof window === "undefined") return false;
  if (!isSupabaseConfigured()) return false;
  if (!activeAuthUser || !activeAuthUser.emailVerified) return false;
  if (requireSeeded && authSession.dbSeeded !== true) return false;
  return true;
}

export function isVerifiedCommercialReady(session: AuthSession = authSession): boolean {
  return Boolean(session.uid && session.emailVerified && session.dbSeeded === true);
}

export function assertVerifiedSession(opts?: { adminOnly?: boolean }): void {
  if (isTestEnvironment()) {
    if (opts?.adminOnly && authSession.uid && !authSession.isAdmin && getState().role !== "admin") {
      throw new Error("Ця дія доступна лише адміністратору ROVVELA CONTROL.");
    }
    return;
  }
  if (!authSession.uid || !activeAuthUser) {
    throw new Error("Увійдіть у свій обліковий запис для виконання цієї дії.");
  }
  if (!activeAuthUser.emailVerified) {
    throw new Error(
      "Підтвердьте електронну пошту, щоб виконувати комерційні дії та керувати об'єктами.",
    );
  }
  if (opts?.adminOnly && !authSession.isAdmin) {
    throw new Error("Ця дія доступна лише адміністратору ROVVELA CONTROL.");
  }
}

export function assertCommercialWriteAllowed(opts?: {
  adminOnly?: boolean;
  permission?: AdminPermissionKey | AdminPermissionKey[];
}): void {
  assertVerifiedSession(opts);
  if (opts?.permission) {
    const requiredList = Array.isArray(opts.permission) ? opts.permission : [opts.permission];
    const allowed = requiredList.some((perm) => currentAdminHasPermission(perm));
    if (!allowed) {
      const labels = requiredList
        .map((k) => ADMIN_PERMISSION_META.find((m) => m.key === k)?.label ?? k)
        .join(" або ");
      throw new Error(`Недостатньо прав адміністратора: потрібен доступ до «${labels}».`);
    }
  }
  if (isTestEnvironment()) return;
  if (authSession.dbSeeded !== true) {
    throw new Error(
      "База даних Supabase ще не ініціалізована. Підключіть Supabase та застосуйте SQL-міграції.",
    );
  }
}

function reportAsyncError(err: unknown, fallbackMessage: string) {
  console.error(err);
  const raw = err instanceof Error ? err.message : fallbackMessage;
  let friendly = fallbackMessage;
  if (raw.includes("забронювали") || raw.includes("заброньовано") || raw.includes("недоступний") || raw.includes("зайняті")) {
    friendly = raw;
  } else if (raw.includes("permission") || raw.includes("row-level security")) {
    friendly = "Недостатньо прав у Supabase (RLS) для виконання цієї дії";
  }
  toast.error(friendly);
}

let realtimeRefreshTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRealtimeRefresh() {
  if (typeof window === "undefined") return;
  if (realtimeRefreshTimer !== null) {
    clearTimeout(realtimeRefreshTimer);
  }
  realtimeRefreshTimer = setTimeout(() => {
    realtimeRefreshTimer = null;
    void refreshFromSupabase();
  }, 300);
}

export async function refreshFromSupabase() {
  if (typeof window === "undefined") return;
  if (!isSupabaseConfigured()) {
    const guestFavs = loadGuestFavorites();
    setState((prev) => ({ ...prev, role: null, favorites: guestFavs }));
    authSession = {
      ...INITIAL_AUTH,
      authReady: true,
      dbSeeded: false,
      syncing: false,
    };
    emitAuth();
    setCatalogSync({
      status: "ready",
      refreshing: false,
      error: null,
      lastLoadedAt: Date.now(),
    });
    return;
  }

  const seq = ++refreshSeq;
  const userSnapshot = activeAuthUser;
  authSession = { ...authSession, syncing: true };
  emitAuth();
  setCatalogSync({
    status: catalogSyncState.lastLoadedAt === null ? "loading" : catalogSyncState.status,
    refreshing: true,
    error: catalogSyncState.lastLoadedAt === null ? null : catalogSyncState.error,
    lastLoadedAt: catalogSyncState.lastLoadedAt,
  });

  const run = (async () => {
    const awaitSuperseded = async (): Promise<boolean> => {
      if (seq === refreshSeq) return false;
      if (activeRefreshPromise && activeRefreshPromise !== run) {
        await activeRefreshPromise;
      }
      return true;
    };

    try {
      if (userSnapshot) {
        const loadedData = await loadAuthenticatedUserData(userSnapshot);
        if (await awaitSuperseded()) return;
        bookingLocks = loadedData.bookingLocks;
        emitLocks();

      const fallback = getSeed();
      const prevUid = authSession.uid;
      const isSameSession = Boolean(prevUid && prevUid === userSnapshot.uid);
      const accountRole: Role = loadedData.isAdmin
        ? "admin"
        : loadedData.currentUserRecord.role === "host"
          ? "host"
          : "traveler";
      const canHost = Boolean(
        loadedData.isAdmin ||
          loadedData.currentUserRecord.canHost ||
          accountRole === "host",
      );

      setState((prev) => {
        const preservedWorkspace =
          isSameSession &&
          prev.role &&
          (prev.role !== "admin" || loadedData.isAdmin)
            ? prev.role
            : accountRole;

        const cleanListings = (loadedData.state.listings ?? []).filter(
          (l) =>
            !isListingDeleted(l) &&
            !deletedListingIds.has(l.id) &&
            !isDemoListingRecord(l) &&
            !isLegacyDemoListingId(l.id),
        );
        const cleanUsers = (loadedData.state.users ?? [loadedData.currentUserRecord]).filter(
          (u) => u.id === loadedData.currentUserRecord.id || !isDemoEmail(u.email),
        );
        const cleanFavorites = loadedData.favorites.filter((id) => !isLegacyDemoListingId(id));

        return {
          ...prev,
          version: STATE_VERSION,
          role: preservedWorkspace,
          settings: {
            ...(loadedData.state.settings ?? fallback.settings),
            showDemoListings: false,
          },
          disabledCategories: loadedData.state.disabledCategories ?? [],
          regions: mergeCanonicalRegions(loadedData.state.regions ?? fallback.regions),
          users: cleanUsers,
          listings: cleanListings,
          bookings: loadedData.state.bookings ?? [],
          payments: loadedData.state.payments ?? [],
          payoutRequests: loadedData.state.payoutRequests ?? [],
          commissionEntries: loadedData.state.commissionEntries ?? [],
          commissionPayments: loadedData.state.commissionPayments ?? [],
          commissionRateHistory: loadedData.state.commissionRateHistory ?? [],
          notifications: loadedData.state.notifications ?? [],
          legalDocs: loadedData.state.legalDocs ?? DEFAULT_LEGAL_DOCS,
          legalDocVersions: loadedData.state.legalDocVersions ?? prev.legalDocVersions ?? [],
          legalConsents: loadedData.state.legalConsents ?? prev.legalConsents ?? [],
          reviews: loadedData.state.reviews ?? [],
          tickets: loadedData.state.tickets ?? [],
          threads: loadedData.state.threads ?? [],
          notices: loadedData.state.notices ?? [],
          audit: loadedData.state.audit ?? [],
          favorites: cleanFavorites,
          draft: shouldPreserveLocalDraft(prev.draft, loadedData.draft)
            ? prev.draft
            : loadedData.draft && loadedData.draft.form
              ? {
                  ...loadedData.draft,
                  form: normalizeListingForm(loadedData.draft.form),
                }
              : prev.draft,
        };
      });

      authSession = {
        authReady: true,
        uid: userSnapshot.uid,
        email: userSnapshot.email,
        emailVerified: userSnapshot.emailVerified,
        displayName: userSnapshot.displayName,
        photoURL: userSnapshot.photoURL,
        isAdmin: loadedData.isAdmin,
        isPrimaryAdmin: Boolean(loadedData.isPrimaryAdmin),
        ...(loadedData.adminPermissions ? { adminPermissions: loadedData.adminPermissions } : {}),
        accountRole,
        canHost,
        isTester: Boolean(loadedData.isAdmin || loadedData.currentUserRecord.isTester),
        passwordRecovery: Boolean(authSession.passwordRecovery),
        dbSeeded: loadedData.dbSeeded,
        syncing: false,
      };
      emitAuth();
      setCatalogSync({
        status: "ready",
        refreshing: false,
        error: null,
        lastLoadedAt: Date.now(),
      });

      const desiredChannelKey = !loadedData.dbSeeded
        ? ""
        : userSnapshot.emailVerified
          ? `live:${userSnapshot.uid}:${loadedData.isAdmin ? "1" : "0"}`
          : "public";
      if (activeLiveChannelKey !== desiredChannelKey) {
        liveUnsub?.();
        liveUnsub = null;
        activeLiveChannelKey = desiredChannelKey;
        if (loadedData.dbSeeded && userSnapshot.emailVerified) {
          liveUnsub = subscribeLiveUpdates(userSnapshot.uid, loadedData.isAdmin, () => {
            scheduleRealtimeRefresh();
          });
        } else if (loadedData.dbSeeded) {
          liveUnsub = subscribePublicCatalogUpdates(() => {
            scheduleRealtimeRefresh();
          });
        }
      }
    } else {
      const pub = await loadPublicCatalog();
      if (await awaitSuperseded()) return;
      bookingLocks = pub.bookingLocks;
      emitLocks();

      const fallback = getSeed();
      const guestFavs = loadGuestFavorites();
      if (pub.dbSeeded) {
        setState((prev) => ({
          ...prev,
          version: STATE_VERSION,
          role: null,
          settings: {
            ...(pub.state.settings ?? fallback.settings),
            showDemoListings: false,
          },
          disabledCategories: pub.state.disabledCategories ?? [],
          regions: mergeCanonicalRegions(pub.state.regions ?? []),
          users: (pub.state.users ?? []).filter((u) => !isDemoEmail(u.email)),
          listings: (pub.state.listings ?? []).filter(
            (l) =>
              !isListingDeleted(l) &&
              !deletedListingIds.has(l.id) &&
              !isDemoListingRecord(l) &&
              !isLegacyDemoListingId(l.id),
          ),
          reviews: pub.state.reviews ?? [],
          legalDocs: pub.state.legalDocs ?? DEFAULT_LEGAL_DOCS,
          legalDocVersions: [],
          legalConsents: [],
          bookings: [],
          payments: [],
          payoutRequests: [],
          commissionEntries: [],
          commissionPayments: [],
          commissionRateHistory: [],
          notifications: [],
          tickets: [],
          threads: [],
          audit: [],
          notices: [],
          favorites: guestFavs,
          draft: null,
        }));
        if (activeLiveChannelKey !== "public") {
          liveUnsub?.();
          activeLiveChannelKey = "public";
          liveUnsub = subscribePublicCatalogUpdates(() => {
            scheduleRealtimeRefresh();
          });
        }
      } else {
        setState((prev) => ({ ...prev, role: null, favorites: guestFavs }));
      }
      authSession = {
        ...INITIAL_AUTH,
        authReady: true,
        dbSeeded: pub.dbSeeded,
        syncing: false,
      };
      emitAuth();
      setCatalogSync({
        status: "ready",
        refreshing: false,
        error: null,
        lastLoadedAt: Date.now(),
      });
    }
  } catch (err) {
    if (await awaitSuperseded()) return;
    console.error("Failed to sync Supabase:", err);
    const message =
      err instanceof Error && err.message.trim()
        ? err.message.trim()
        : "Не вдалося підключитися до бази даних Supabase. Перевірте з'єднання та спробуйте ще раз.";
    authSession = { ...authSession, authReady: true, syncing: false };
    emitAuth();
    setCatalogSync({
      status: "error",
      refreshing: false,
      error: message,
      lastLoadedAt: catalogSyncState.lastLoadedAt,
    });
  }
  })();

  activeRefreshPromise = run;
  try {
    await run;
  } finally {
    if (activeRefreshPromise === run) {
      activeRefreshPromise = null;
    }
  }
}

export function initSupabaseSync(): () => void {
  if (typeof window === "undefined") return () => {};
  if (syncInitialized) return () => {};
  syncInitialized = true;
  lastAuthSyncKey = null;
  if (isSupabaseConfigured() && !isTestEnvironment() && catalogSyncState.lastLoadedAt === null) {
    setCatalogSync({
      status: "loading",
      refreshing: true,
      error: null,
      lastLoadedAt: null,
    });
  }

  const unsubAuth = subscribeAuthState((user, _session, event) => {
    activeAuthUser = user;
    if (event === "PASSWORD_RECOVERY") {
      authSession = { ...authSession, passwordRecovery: true };
      emitAuth();
    }
    if (!user) {
      liveUnsub?.();
      liveUnsub = null;
      activeLiveChannelKey = "";
      if (authSession.passwordRecovery) {
        authSession = { ...authSession, passwordRecovery: false };
        emitAuth();
      }
    }
    const authKey = user
      ? `${user.uid}:${user.emailVerified ? "1" : "0"}:${user.email ?? ""}`
      : "anon";
    const isRoutineDuplicate =
      lastAuthSyncKey === authKey &&
      (event === "INITIAL_SESSION" ||
        event === "TOKEN_REFRESHED" ||
        (event === "SIGNED_IN" &&
          Boolean(user && authSession.uid === user.uid && !authSession.syncing)));
    if (isRoutineDuplicate) {
      return;
    }
    lastAuthSyncKey = authKey;
    void refreshFromSupabase();
  });

  return () => {
    unsubAuth();
    if (realtimeRefreshTimer !== null) {
      clearTimeout(realtimeRefreshTimer);
      realtimeRefreshTimer = null;
    }
    liveUnsub?.();
    liveUnsub = null;
    activeLiveChannelKey = "";
    lastAuthSyncKey = null;
    syncInitialized = false;
  };
}

export async function syncAuthCallbackSession(
  user: SupabaseAuthUser | null,
): Promise<AuthSession> {
  const resolvedUser = user ?? (await getCurrentAuthUser()) ?? (await reloadCurrentUser());
  activeAuthUser = resolvedUser;
  lastAuthSyncKey = resolvedUser
    ? `${resolvedUser.uid}:${resolvedUser.emailVerified ? "1" : "0"}:${resolvedUser.email ?? ""}`
    : "anon";
  await refreshFromSupabase();
  return authSession;
}

export async function loginWithGoogle(options?: {
  requestedRole?: SelfRegistrableRole;
}): Promise<void> {
  await signInWithGoogle(options);
}

export async function loginWithApple(options?: {
  requestedRole?: SelfRegistrableRole;
}): Promise<void> {
  await signInWithApple(options);
}

export async function loginWithFacebook(options?: {
  requestedRole?: SelfRegistrableRole;
}): Promise<void> {
  await signInWithFacebook(options);
}

export function setPasswordRecoveryMode(active: boolean): void {
  authSession = { ...authSession, passwordRecovery: active };
  emitAuth();
}

export async function completePasswordReset(newPassword: string): Promise<void> {
  await updateUserPassword(newPassword);
  authSession = { ...authSession, passwordRecovery: false };
  emitAuth();
}

let passwordChangeHandlerForTests:
  | ((currentPassword: string, newPassword: string) => Promise<void>)
  | null = null;

/** Test-only hook for verifying self-service password change without hitting live Supabase Auth. */
export function setPasswordChangeHandlerForTests(
  handler: ((currentPassword: string, newPassword: string) => Promise<void>) | null,
): void {
  if (!isTestEnvironment()) return;
  passwordChangeHandlerForTests = handler;
}

/**
 * Allows an authenticated administrator (or signed-in user) to change their own password
 * after confirming their current password. Never logs or stores plaintext passwords.
 */
export async function changeCurrentAccountPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  assertVerifiedSession();
  if (!currentPassword) {
    throw new Error("Введіть поточний пароль для підтвердження.");
  }
  if (newPassword.length < 8) {
    throw new Error("Новий пароль має містити щонайменше 8 символів.");
  }
  if (newPassword !== confirmPassword) {
    throw new Error("Новий пароль і підтвердження не збігаються.");
  }
  if (newPassword === currentPassword) {
    throw new Error("Новий пароль має відрізнятися від поточного.");
  }

  if (isTestEnvironment() && passwordChangeHandlerForTests) {
    await passwordChangeHandlerForTests(currentPassword, newPassword);
  } else {
    await changeUserPasswordWithCurrent(currentPassword, newPassword);
  }

  let auditEntry: AuditEntry | undefined;
  setState((s) => {
    const me = currentUser(s);
    const targetLabel = me ? `${me.name} (${me.email})` : authSession.email ?? "Адміністратор";
    auditEntry = makeAuditEntry(s, "Змінено пароль власного акаунта", targetLabel);
    return audit(s, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && auditEntry && authSession.uid) {
    void persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
  }
}

export async function registerWithEmailAccount(
  name: string,
  email: string,
  password: string,
  options?: { marketingConsent?: boolean; requestedRole?: SelfRegistrableRole },
): Promise<{ verificationSent: boolean }> {
  const safeRole = sanitizeRegistrableRole(options?.requestedRole);
  const result = await registerWithEmail(name, email, password, safeRole);
  activeAuthUser = result.user;
  await refreshFromSupabase();
  const marketingConsent = Boolean(options?.marketingConsent);
  if (result.user?.uid) {
    const ts = now();
    const docs = getLegalDocList(getState().legalDocs);
    const createdConsents: UserLegalConsent[] = MANDATORY_REGISTRATION_SLUGS.map((slug) => {
      const doc = docs.find((d) => d.slug === slug);
      return {
        id: uid("cns"),
        userId: result.user!.uid,
        userUid: result.user!.uid,
        userEmail: result.user!.email ?? email.trim().toLowerCase(),
        userName: name.trim() || result.user!.displayName || email.trim(),
        documentSlug: slug,
        documentTitle: doc?.title ?? slug,
        documentVersion: doc?.version ?? CURRENT_LEGAL_VERSION,
        consentType: "mandatory_registration",
        accepted: true,
        ...(doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {}),
        acceptedAt: ts,
      };
    });
    if (safeRole === "host") {
      for (const slug of MANDATORY_HOST_SLUGS) {
        const doc = docs.find((d) => d.slug === slug);
        createdConsents.push({
          id: uid("cns"),
          userId: result.user.uid,
          userUid: result.user.uid,
          userEmail: result.user.email ?? email.trim().toLowerCase(),
          userName: name.trim() || result.user.displayName || email.trim(),
          documentSlug: slug,
          documentTitle: doc?.title ?? slug,
          documentVersion: doc?.version ?? CURRENT_HOST_LEGAL_VERSION,
          consentType: "mandatory_host",
          accepted: true,
          ...(doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {}),
          acceptedAt: ts,
        });
      }
    }
    createdConsents.push({
      id: uid("cns"),
      userId: result.user.uid,
      userUid: result.user.uid,
      userEmail: result.user.email ?? email.trim().toLowerCase(),
      userName: name.trim() || result.user.displayName || email.trim(),
      documentSlug: "marketing",
      documentTitle: "Опціональна згода на маркетингові та сервісні новини",
      documentVersion: CURRENT_LEGAL_VERSION,
      consentType: "optional_marketing",
      accepted: marketingConsent,
      acceptedAt: ts,
    });
    setState((s) => ({
      ...s,
      role: safeRole,
      users: s.users.map((u) =>
        u.id === result.user!.uid || u.uid === result.user!.uid
          ? {
              ...u,
              role: u.role === "admin" ? "admin" : safeRole,
              canHost: u.role === "admin" || safeRole === "host" || Boolean(u.canHost),
              legalAcceptedAt: ts,
              legalVersion: CURRENT_LEGAL_VERSION,
              ...(safeRole === "host"
                ? { hostTermsAcceptedAt: ts, hostTermsVersion: CURRENT_HOST_LEGAL_VERSION }
                : {}),
              marketingConsent,
              marketingConsentUpdatedAt: ts,
            }
          : u,
      ),
      legalConsents: [...createdConsents, ...(s.legalConsents ?? [])],
    }));
    if (canWriteSupabase(false)) {
      void persistUserFields(result.user.uid, {
        ...(safeRole === "host" && !authSession.isAdmin
          ? {
              role: "host",
              canHost: true,
              hostTermsAcceptedAt: ts,
              hostTermsVersion: CURRENT_HOST_LEGAL_VERSION,
            }
          : {}),
        legalAcceptedAt: ts,
        legalVersion: CURRENT_LEGAL_VERSION,
        marketingConsent,
        marketingConsentUpdatedAt: ts,
      }).catch(() => {});
      void persistUserLegalConsents(createdConsents).catch(() => {});
    }
    void emitCommercialNotification({
      userId: result.user.uid,
      userUid: result.user.uid,
      role: safeRole,
      event: "account_registered",
      title: "Вітаємо у ROVVELA",
      body: result.verificationSent
        ? "Акаунт створено. Підтвердіть електронну пошту за посиланням із листа, щоб активувати бронювання та кабінет."
        : safeRole === "host"
          ? "Акаунт власника створено та активовано. Ви можете додати свій перший об'єкт у кабінеті ROVVELA HOST."
          : "Акаунт створено та активовано. Ви можете бронювати житло або за бажанням стати власником об'єкта.",
      link: safeRole === "host" ? "/host" : "/profile",
    }).catch(() => {});
  }
  return { verificationSent: result.verificationSent };
}

export async function loginWithEmailAccount(email: string, password: string): Promise<void> {
  const user = await signInWithEmail(email, password);
  activeAuthUser = user;
  await refreshFromSupabase();
}

export async function sendResetPasswordEmail(email: string): Promise<void> {
  await sendPasswordReset(email);
}

export async function resendEmailVerification(): Promise<boolean> {
  return resendVerificationEmail(activeAuthUser?.email ?? undefined);
}

export async function checkEmailVerification(): Promise<boolean> {
  const updated = await reloadCurrentUser();
  activeAuthUser = updated;
  await refreshFromSupabase();
  return Boolean(updated?.emailVerified);
}

export async function logoutAccount(): Promise<void> {
  liveUnsub?.();
  liveUnsub = null;
  await logOut();
  activeAuthUser = null;
  setState((s) => ({ ...s, role: null, draft: null }));
  await refreshFromSupabase();
}

// ---------- helpers ----------
export const now = () => {
  const d = new Date();
  return `${toISODate(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:00`;
};
const uid = (p: string) =>
  `${p}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;

export function currentUser(s: AppState): User | null {
  if (authSession.uid) {
    return s.users.find((u) => u.id === authSession.uid || u.uid === authSession.uid) ?? null;
  }
  if (!isTestEnvironment() || !s.role) return null;
  return s.users.find((u) => u.id === DEMO_ACCOUNT[s.role as Role]) ?? null;
}

export function isDemoListingRecord(l: Pick<Listing, "isDemo" | "status">): boolean {
  return Boolean(l.isDemo || l.status === "demo");
}

export function canUseTestMode(
  s: Pick<AppState, "settings">,
  session: AuthSession = authSession,
): boolean {
  if (s.settings.testModeEnabled === false) return false;
  return Boolean(session.isAdmin || session.isTester);
}

export function isOwnerOfListing(
  l: Pick<Listing, "hostId" | "hostUid">,
  user: User | null,
): boolean {
  if (!user) return false;
  return (
    Boolean(user.uid && l.hostUid && l.hostUid === user.uid) ||
    Boolean(l.hostUid && l.hostUid === user.id) ||
    l.hostId === user.id
  );
}

function isAdminActor(s: AppState): boolean {
  if (isTestEnvironment()) {
    return s.role === "admin" || authSession.isAdmin;
  }
  return Boolean(authSession.isAdmin);
}

/**
 * Returns true strictly when the currently signed-in user is the active Primary Administrator
 * (project owner), who exclusively holds rights to appoint, revoke, block, or delete other admins.
 */
export function isCurrentUserPrimaryAdmin(
  s: AppState = getState(),
  session: AuthSession = authSession,
): boolean {
  const me = currentUser(s);
  if (isTestEnvironment()) {
    const activeAdmin = Boolean(session.isAdmin || s.role === "admin");
    if (!activeAdmin) return false;
    if (session.isPrimaryAdmin === true) return true;
    if (session.isPrimaryAdmin === false) return false;
    if (isPrimaryAdminUser(me)) return true;
    return isPrimaryAdminEmail(session.email);
  }
  if (!session.isAdmin) return false;
  return Boolean(session.isPrimaryAdmin) || isPrimaryAdminUser(me);
}

export function getCurrentAdminPermissions(
  s: AppState = getState(),
  session: AuthSession = authSession,
): AdminPermissions {
  const me = currentUser(s);
  const activeAdmin = isTestEnvironment()
    ? Boolean(session.isAdmin || s.role === "admin")
    : Boolean(session.isAdmin);
  if (!activeAdmin) {
    return {
      siteSettings: false,
      commissionsFinance: false,
      bankingRequisites: false,
      usersListings: false,
    };
  }
  const primary = isCurrentUserPrimaryAdmin(s, session);
  if (primary) {
    return { ...FULL_ADMIN_PERMISSIONS };
  }
  const raw = session.adminPermissions ?? me?.adminPermissions ?? null;
  return normalizeAdminPermissions(raw, false);
}

export function currentAdminHasPermission(
  permission: AdminPermissionKey,
  s: AppState = getState(),
  session: AuthSession = authSession,
): boolean {
  const me = currentUser(s);
  const activeAdmin = isTestEnvironment()
    ? Boolean(session.isAdmin || s.role === "admin")
    : Boolean(session.isAdmin);
  if (!activeAdmin) return false;
  if (isCurrentUserPrimaryAdmin(s, session)) return true;
  return hasAdminPermission(
    {
      id: session.uid ?? me?.id,
      email: session.email ?? me?.email,
      role: "admin",
      isAdmin: true,
      isPrimaryAdmin: false,
      status: me?.status ?? "active",
      adminPermissions: session.adminPermissions ?? me?.adminPermissions ?? null,
    },
    permission,
  );
}

function assertCanManageListing(s: AppState, listing: Listing): void {
  const me = currentUser(s);
  if (me && isOwnerOfListing(listing, me)) return;
  if (isAdminActor(s)) {
    if (!currentAdminHasPermission("usersListings", s)) {
      throw new Error(
        "Недостатньо прав адміністратора: потрібен доступ до «Користувачі та оголошення».",
      );
    }
    return;
  }
  throw new Error("У вас немає прав для керування чужим оголошенням");
}

export function isHostOfRecord(
  rec: { hostId: string; hostUid?: string },
  user: User | null,
): boolean {
  if (!user) return false;
  return (
    Boolean(user.uid && rec.hostUid && rec.hostUid === user.uid) ||
    Boolean(rec.hostUid && rec.hostUid === user.id) ||
    rec.hostId === user.id
  );
}

export function isTravelerOfRecord(
  rec: { travelerId: string; travelerUid?: string },
  user: User | null,
): boolean {
  if (!user) return false;
  return (
    Boolean(user.uid && rec.travelerUid && rec.travelerUid === user.uid) ||
    Boolean(rec.travelerUid && rec.travelerUid === user.id) ||
    rec.travelerId === user.id
  );
}

function makeAuditEntry(
  s: AppState,
  action: string,
  target: string,
  result: "success" | "denied" = "success",
): AuditEntry {
  const actor = currentUser(s)?.name ?? "Система";
  return {
    id: uid("au"),
    at: now(),
    actor,
    ...(authSession.uid ? { actorUid: authSession.uid } : {}),
    action,
    target,
    result,
  };
}

function audit(
  s: AppState,
  action: string,
  target: string,
  result: "success" | "denied" = "success",
  entry?: AuditEntry,
): AppState {
  const rec = entry ?? makeAuditEntry(s, action, target, result);
  return { ...s, audit: [rec, ...s.audit] };
}

const patchListing = (s: AppState, id: string, fn: (l: Listing) => Listing): AppState => ({
  ...s,
  listings: s.listings.map((l) => (l.id === id ? fn(l) : l)),
});

function createNoticeRecord(
  hostId: string,
  hostUid: string,
  text: string,
  bookingId = "",
): HostNotice {
  return { id: uid("n"), hostId, hostUid, bookingId, text, at: now(), read: false };
}

const notify = (s: AppState, hostId: string, text: string, noticeRec?: HostNotice): AppState => ({
  ...s,
  notices: [noticeRec ?? { id: uid("n"), hostId, text, at: now(), read: false }, ...s.notices],
});

// ---------- session ----------
/**
 * Switches the active UI workspace (TRAVEL / HOST / CONTROL).
 * CRITICAL: Never overwrites or downgrades the persistent account role in Supabase
 * (especially admin accounts managing their own listings in /host, or hosts browsing /).
 */
export const setRole = (role: Role | null) => {
  if (!isTestEnvironment() && role === "admin" && !authSession.isAdmin) {
    toast.error("Панель ROVVELA CONTROL доступна лише адміністраторам");
    return;
  }
  setState((s) => ({ ...s, role }));
  if (canWriteSupabase(false) && authSession.uid && role) {
    const activeUid = authSession.uid;
    void persistUserFields(activeUid, { lastActive: now() }).catch(() => {});
  }
};

/**
 * Enables host capability on the currently signed-in account without creating a duplicate profile.
 * - For a traveler: upgrades persistent profile role to 'host' and sets canHost = true.
 * - For an admin: preserves role = 'admin' untouched and sets canHost = true.
 */
export function activateHostCapability(): void {
  assertVerifiedSession();
  const ts = now();
  let targetProfileId = "";
  let shouldUpgradeRoleToHost = false;

  setState((s) => {
    const me = currentUser(s);
    if (!me) return s;
    targetProfileId = me.id;
    const isAdminAccount = authSession.isAdmin || me.role === "admin";
    shouldUpgradeRoleToHost = !isAdminAccount && me.role === "traveler";
    return {
      ...s,
      users: s.users.map((u) =>
        u.id === me.id
          ? {
              ...u,
              role: isAdminAccount ? "admin" : "host",
              canHost: true,
              lastActive: ts,
            }
          : u,
      ),
    };
  });

  authSession = {
    ...authSession,
    canHost: true,
    accountRole: authSession.isAdmin ? "admin" : "host",
  };
  emitAuth();

  if (targetProfileId && canWriteSupabase(false)) {
    void persistUserFields(targetProfileId, {
      ...(shouldUpgradeRoleToHost ? { role: "host" } : {}),
      canHost: true,
      lastActive: ts,
    }).catch((err) => reportAsyncError(err, "Не вдалося активувати кабінет власника"));
  }
}

// ---------- traveler ----------
export const toggleFavorite = (id: string) => {
  let nextFavs: string[] = [];
  let added = false;
  setState((s) => {
    const exists = s.favorites.includes(id);
    added = !exists;
    nextFavs = exists ? s.favorites.filter((f) => f !== id) : [...s.favorites, id];
    return { ...s, favorites: nextFavs };
  });
  if (canWriteSupabase(false) && authSession.uid) {
    void persistFavorites(authSession.uid, id, added).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити обране");
      void refreshFromSupabase();
    });
  } else if (!authSession.uid && !isTestEnvironment()) {
    saveGuestFavorites(nextFavs);
  }
};

export function createBooking(
  listingId: string,
  from: string,
  to: string,
  guests: number,
  opts?: {
    initialStatus?: "confirmed" | "pending" | "awaiting_payment";
    isTest?: boolean;
    paymentMethod?: DirectPaymentMethod;
    /** Internal flag when server/DB already persisted the booking atomically. */
    skipRemotePersist?: boolean;
    /** Optional pre-generated booking ID from atomic server call. */
    bookingId?: string;
    /** Optional authoritative checkout timestamp returned by server. */
    checkoutAt?: string;
  },
): string {
  assertCommercialWriteAllowed();
  let createdBooking: Booking | null = null;
  let createdNotice: HostNotice | null = null;
  // Instant Booking model: every new booking is immediately confirmed on free dates (zero manual approval step).
  const initialStatus: BookingStatus = "confirmed";
  let id = opts?.bookingId?.trim() || `RV-${Math.floor(2000 + Math.random() * 7000)}`;

  setState((s) => {
    const l = s.listings.find((x) => x.id === listingId);
    const me = currentUser(s);
    const effectiveRole = s.role ?? (authSession.uid ? (authSession.accountRole ?? me?.role ?? "traveler") : null);
    if (!l || !me || !effectiveRole || me.status === "blocked") {
      throw new Error("Бронювання недоступне");
    }
    const hostUser = s.users.find((u) => u.id === l.hostId || (l.hostUid && u.uid === l.hostUid));
    if (hostUser?.newBookingsRestricted) {
      throw new Error(
        "Прийом нових бронювань для цього власника тимчасово обмежено через прострочену комісію платформи.",
      );
    }

    const isDemo = isDemoListingRecord(l);
    const hasTesterRole = Boolean(
      authSession.isAdmin ||
        authSession.isTester ||
        s.role === "admin" ||
        me.role === "admin" ||
        me.isTester,
    );
    const allowTest = isTestEnvironment() ? hasTesterRole : canUseTestMode(s, authSession);
    const shouldBeTest = Boolean(opts?.isTest || l.isTest || (isDemo && !isTestEnvironment()));

    if (!isTestEnvironment() && isDemo && !allowTest) {
      throw new Error(
        "Демонстраційні оголошення доступні лише для перегляду. Бронювання вимкнене.",
      );
    }
    if (shouldBeTest && !allowTest) {
      throw new Error(
        "Тестовий режим (TEST MODE) доступний лише адміністратору та дозволеним тестувальникам.",
      );
    }

    if (
      !isVisibleToTravelers(
        l,
        s.disabledCategories,
        s.regions.filter((r) => !r.enabled).map((r) => r.id),
        s.settings.showDemoListings === true,
        allowTest,
      )
    ) {
      throw new Error("Об'єкт недоступний для бронювання");
    }

    const relevantBookings = shouldBeTest
      ? s.bookings.filter((b) => Boolean(b.isTest))
      : getLockedBookingsForAvailability(
          listingId,
          s.bookings.filter((b) => !b.isTest),
        );
    const issue = bookingIssue(l, relevantBookings, from, to, guests);
    if (issue) throw new Error(issue);

    if (shouldBeTest && !opts?.bookingId) {
      id = `TB-${Math.floor(2000 + Math.random() * 7000)}`;
    }

    const acceptedMethods: DirectPaymentMethod[] =
      l.acceptedPaymentMethods && l.acceptedPaymentMethods.length > 0
        ? l.acceptedPaymentMethods
        : ["cash", "card_to_owner"];
    const chosenMethod: DirectPaymentMethod =
      opts?.paymentMethod && acceptedMethods.includes(opts.paymentMethod)
        ? opts.paymentMethod
        : acceptedMethods[0] ?? "cash";

    const effectiveCommissionPct = resolveEffectiveCommissionPct(s.settings, l, hostUser);
    const p = calcPrice(l, from, to, guests, effectiveCommissionPct, 0);

    const hostUid = l.hostUid ?? l.hostId;
    const travelerUid = me.uid ?? me.id;
    const createdTs = now();
    const checkOutTime = normalizeCheckOutTime(l.checkOut);
    const timezone = normalizeTimezone(l.timezone);
    const checkoutAt = opts?.checkoutAt || computeCheckoutTimestampIso(to, checkOutTime, timezone);

    createdBooking = {
      id,
      listingId,
      travelerId: me.id,
      travelerUid,
      hostId: l.hostId,
      hostUid,
      from,
      to,
      checkOutTime,
      timezone,
      checkoutAt,
      guests,
      nights: p.nights,
      total: p.total,
      commission: p.commission,
      commissionPct: p.commissionPct,
      providerFeePct: 0,
      providerFee: 0,
      netPlatformRevenue: p.commission,
      status: initialStatus,
      paymentStatus: "unpaid",
      paymentMethod: chosenMethod,
      hostPaymentStatus: "awaiting_onsite",
      hostCheckInStatus: "pending",
      travelerCheckInStatus: "pending",
      hostStayConfirmation: "pending",
      travelerStayConfirmation: "pending",
      currency: l.currency ?? s.settings.defaultCurrency,
      createdAt: createdTs,
      lifecycleEvents: appendBookingEvent(
        [],
        {
          type: "booking_auto_confirmed",
          actorRole: "traveler",
          actorId: me.id,
          actorName: me.name,
          note: `Миттєве бронювання підтверджено автоматично (${from} — ${to}, виїзд до ${checkOutTime})`,
        },
        createdTs,
      ),
      ...(shouldBeTest ? { isTest: true } : {}),
    };
    createdNotice = createNoticeRecord(
      l.hostId,
      hostUid,
      shouldBeTest
        ? `[TEST] Тестове бронювання ${id} на «${l.title}» підтверджено автоматично`
        : `Нове підтверджене бронювання ${id} на «${l.title}» (${from} — ${to}, гостей: ${guests}). Дати автоматично закрито в календарі; оплата проживання — власнику на місці.`,
      id,
    );

    const next: AppState = {
      ...s,
      bookings: [createdBooking, ...s.bookings],
    };
    return notify(next, l.hostId, createdNotice.text, createdNotice);
  });

  if (createdBooking && !(createdBooking as Booking).isTest) {
    const bSnap = createdBooking as Booking;
    const existingKeys = new Set(bookingLocks.map((lk) => lk.id));
    const added: BookingLock[] = [];
    for (let i = 0; i < bSnap.nights; i += 1) {
      const date = addDays(bSnap.from, i);
      const lockId = `${bSnap.listingId}_${date}`;
      if (!existingKeys.has(lockId)) {
        added.push({
          id: lockId,
          listingId: bSnap.listingId,
          bookingId: bSnap.id,
          date,
          hostUid: bSnap.hostUid ?? bSnap.hostId,
        });
      }
    }
    if (added.length) {
      bookingLocks = [...bookingLocks, ...added];
      emitLocks();
    }
  }

  if (!opts?.skipRemotePersist && canWriteSupabase() && createdBooking && createdNotice) {
    const bookingSnapshot = createdBooking;
    const noticeSnapshot = createdNotice;
    void persistCreateBooking(bookingSnapshot, noticeSnapshot).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти бронювання в базі даних");
      void refreshFromSupabase();
    });
  }

  if (createdBooking) {
    const bSnap = createdBooking as Booking;
    const sNow = getState();
    const hostUser = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
    const travelerUser = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    const listing = sNow.listings.find((l) => l.id === bSnap.listingId);
    const listingTitle = listing?.title ?? "Об'єкт";
    void emitCommercialNotification({
      userId: bSnap.hostId,
      userUid: bSnap.hostUid ?? bSnap.hostId,
      role: "host",
      event: "booking_confirmed",
      title: `Нове підтверджене бронювання ${bSnap.id}`,
      body: `${travelerUser?.name ?? "Мандрівник"} забронював «${listingTitle}» (${bSnap.from} — ${bSnap.to}, гостей: ${bSnap.guests}, сума: ${bSnap.total} ${bSnap.currency ?? "UAH"}). Дати автоматично заблоковано, оплата проживання — власнику на місці.`,
      emailTo: hostUser?.email,
      link: buildBookingDeepLink("host", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `booking_created:host:${bSnap.id}`,
    });
    void emitCommercialNotification({
      userId: bSnap.travelerId,
      userUid: bSnap.travelerUid ?? bSnap.travelerId,
      role: "traveler",
      event: "booking_confirmed",
      title: `Бронювання ${bSnap.id} підтверджено`,
      body: `Бронювання «${listingTitle}» (${bSnap.from} — ${bSnap.to}, гостей: ${bSnap.guests}, ${bSnap.total} ${bSnap.currency ?? "UAH"}) автоматично підтверджено. Заїзд: ${bSnap.from}, виїзд до ${bSnap.checkOutTime ?? "12:00"} (${bSnap.to}). Оплата проживання — власнику на місці.`,
      emailTo: travelerUser?.email,
      link: buildBookingDeepLink("traveler", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `booking_created:traveler:${bSnap.id}`,
    });
  }

  return id;
}

/**
 * Atomic Instant Booking entry point for UI & production flows:
 * 1) Validates availability & rules locally.
 * 2) When connected to server/Supabase, executes atomic DB booking creation BEFORE mutating local state
 *    so concurrent double-booking attempts strictly fail with a clear conflict error (409) without stale optimistic records.
 * 3) Updates local store, calendar locks, and notifications immediately with `status = "confirmed"`.
 */
export async function createInstantBooking(
  listingId: string,
  from: string,
  to: string,
  guests: number,
  opts?: {
    isTest?: boolean;
    paymentMethod?: DirectPaymentMethod;
  },
): Promise<{ bookingId: string; booking: Booking }> {
  assertCommercialWriteAllowed();
  const s = getState();
  const l = s.listings.find((x) => x.id === listingId);
  const me = currentUser(s);
  const effectiveRole =
    s.role ?? (authSession.uid ? (authSession.accountRole ?? me?.role ?? "traveler") : null);
  if (!l || !me || !effectiveRole || me.status === "blocked") {
    throw new Error("Бронювання недоступне");
  }
  const hostUser = s.users.find((u) => u.id === l.hostId || (l.hostUid && u.uid === l.hostUid));
  if (hostUser?.newBookingsRestricted) {
    throw new Error(
      "Прийом нових бронювань для цього власника тимчасово обмежено через прострочену комісію платформи.",
    );
  }
  const isDemo = isDemoListingRecord(l);
  const allowTest = isTestEnvironment()
    ? Boolean(opts?.isTest || authSession.isAdmin || authSession.isTester)
    : canUseTestMode(s, authSession);
  const shouldBeTest = Boolean(opts?.isTest || l.isTest || (isDemo && !isTestEnvironment()));
  if (!isTestEnvironment() && isDemo && !allowTest) {
    throw new Error("Демонстраційні оголошення доступні лише для перегляду. Бронювання вимкнене.");
  }
  const relevantBookings = shouldBeTest
    ? s.bookings.filter((b) => Boolean(b.isTest))
    : getLockedBookingsForAvailability(
        listingId,
        s.bookings.filter((b) => !b.isTest),
      );
  const issue = bookingIssue(l, relevantBookings, from, to, guests);
  if (issue) throw new Error(issue);

  const generatedId = shouldBeTest
    ? `TB-${Math.floor(2000 + Math.random() * 7000)}`
    : `RV-${Math.floor(2000 + Math.random() * 7000)}`;

  let persistedByServer = false;
  let serverCheckoutAt: string | undefined;
  let serverBookingId = generatedId;

  if (!isTestEnvironment() && canWriteSupabase()) {
    const remote = await requestInstantBooking({
      bookingId: generatedId,
      listingId,
      from,
      to,
      guests,
      ...(opts?.paymentMethod ? { paymentMethod: opts.paymentMethod } : {}),
      ...(shouldBeTest ? { isTest: true } : {}),
    });
    if (remote.persistedByServer) {
      persistedByServer = true;
      if (remote.bookingId) serverBookingId = remote.bookingId;
      serverCheckoutAt = remote.checkoutAt;
    } else {
      // Fallback directly to atomic PostgreSQL RPC `create_booking_atomic` before touching local state
      const acceptedMethods: DirectPaymentMethod[] =
        l.acceptedPaymentMethods && l.acceptedPaymentMethods.length > 0
          ? l.acceptedPaymentMethods
          : ["cash", "card_to_owner"];
      const chosenMethod: DirectPaymentMethod =
        opts?.paymentMethod && acceptedMethods.includes(opts.paymentMethod)
          ? opts.paymentMethod
          : acceptedMethods[0] ?? "cash";
      const effectiveCommissionPct = resolveEffectiveCommissionPct(s.settings, l, hostUser);
      const p = calcPrice(l, from, to, guests, effectiveCommissionPct, 0);
      const checkOutTime = normalizeCheckOutTime(l.checkOut);
      const timezone = normalizeTimezone(l.timezone);
      const checkoutAt = computeCheckoutTimestampIso(to, checkOutTime, timezone);
      const createdTs = now();
      const draftBooking: Booking = {
        id: generatedId,
        listingId,
        travelerId: me.id,
        travelerUid: me.uid ?? me.id,
        hostId: l.hostId,
        hostUid: l.hostUid ?? l.hostId,
        from,
        to,
        checkOutTime,
        timezone,
        checkoutAt,
        guests,
        nights: p.nights,
        total: p.total,
        commission: p.commission,
        commissionPct: p.commissionPct,
        status: "confirmed",
        paymentMethod: chosenMethod,
        currency: l.currency ?? s.settings.defaultCurrency,
        createdAt: createdTs,
        ...(shouldBeTest ? { isTest: true } : {}),
      };
      const draftNotice = createNoticeRecord(
        l.hostId,
        l.hostUid ?? l.hostId,
        `Нове підтверджене бронювання ${generatedId} на «${l.title}» (${from} — ${to}, гостей: ${guests}).`,
        generatedId,
      );
      await persistCreateBooking(draftBooking, draftNotice);
      persistedByServer = true;
      serverCheckoutAt = checkoutAt;
    }
  }

  const finalId = createBooking(listingId, from, to, guests, {
    ...(opts?.isTest ? { isTest: opts.isTest } : {}),
    ...(opts?.paymentMethod ? { paymentMethod: opts.paymentMethod } : {}),
    bookingId: serverBookingId,
    ...(serverCheckoutAt ? { checkoutAt: serverCheckoutAt } : {}),
    skipRemotePersist: persistedByServer,
  });

  const created = getState().bookings.find((b) => b.id === finalId);
  if (!created) {
    throw new Error("Не вдалося зберегти бронювання");
  }
  return { bookingId: finalId, booking: created };
}

function accrueCommissionInState(
  s: AppState,
  booking: Booking,
  referenceNowInput?: string | Date,
): { nextState: AppState; createdEntry: CommissionEntry | null } {
  if (booking.isTest) {
    return { nextState: s, createdEntry: null };
  }
  if (booking.commissionEligible === false) {
    return { nextState: s, createdEntry: null };
  }
  const listing = s.listings.find((l) => l.id === booking.listingId);
  if (listing && isDemoListingRecord(listing)) {
    return { nextState: s, createdEntry: null };
  }
  if (hasOpenBookingIssueOrDispute(booking)) {
    return { nextState: s, createdEntry: null };
  }

  const refNow: Date | string = referenceNowInput ?? new Date();
  const refDateStr =
    typeof refNow === "string"
      ? isValidISODate(refNow)
        ? refNow
        : refNow.slice(0, 10)
      : toISODate(refNow);

  // Event B strictly requires explicit verified actual stay proof — NEVER accrues solely
  // because checkout time elapsed or because no complaint was filed.
  const verifiedStay = isBookingVerifiedForCommission(booking);
  if (!verifiedStay) {
    return { nextState: s, createdEntry: null };
  }

  const checkoutElapsed =
    hasCheckoutTimePassed(booking, refNow) ||
    (booking.status === "completed" && Boolean(booking.autoCompletedAt));
  const adminResolvedVerified =
    (booking.status === "completed" || booking.status === "early_checkout") &&
    booking.commissionEligible === true &&
    Boolean(booking.disputeResolvedAt);

  if (!checkoutElapsed && refDateStr < booking.to && !adminResolvedVerified) {
    return { nextState: s, createdEntry: null };
  }
  const existing = (s.commissionEntries ?? []).find((c) => c.bookingId === booking.id);
  if (existing) {
    return { nextState: s, createdEntry: null };
  }
  const effectiveTotal = Math.max(0, Math.round(booking.actualTotal ?? booking.total));
  const pct =
    typeof booking.commissionPct === "number"
      ? booking.commissionPct
      : booking.total > 0
        ? Math.round((booking.commission / booking.total) * 10000) / 100
        : s.settings.commissionPct;
  const amount = Math.round((effectiveTotal * pct) / 100);
  const ts = now();
  const baseDate = isValidISODate(refDateStr) ? refDateStr : ts.slice(0, 10);
  const dueDays = Math.max(1, Number(s.settings.commissionDueDays ?? 14));
  const dueAt = addDays(baseDate, dueDays);
  const entry: CommissionEntry = {
    id: `CE-${booking.id}`,
    bookingId: booking.id,
    listingId: booking.listingId,
    hostId: booking.hostId,
    ...(booking.hostUid ? { hostUid: booking.hostUid } : {}),
    bookingTotal: effectiveTotal,
    commissionPct: pct,
    commissionAmount: amount,
    paidAmount: 0,
    currency: booking.currency ?? s.settings.defaultCurrency,
    status: amount <= 0 ? "paid" : "unpaid",
    accruedAt: ts,
    dueAt,
    ...(amount <= 0 ? { paidAt: ts } : {}),
    createdAt: ts,
    updatedAt: ts,
  };
  return {
    nextState: {
      ...s,
      commissionEntries: [entry, ...(s.commissionEntries ?? [])],
    },
    createdEntry: entry,
  };
}

export const setBookingStatus = (
  id: string,
  status: BookingStatus,
  opts?: { reason?: string },
) => {
  assertCommercialWriteAllowed();
  let targetBooking: Booking | undefined;
  let updatedBooking: Booking | undefined;
  let accruedCommission: CommissionEntry | null = null;
  let travelerName = "";
  let listingTitle = "Об'єкт";
  let auditEntry: AuditEntry | undefined;
  const cleanReason = (opts?.reason ?? "").trim();

  setState((s) => {
    const b = s.bookings.find((x) => x.id === id);
    if (!b) return s;
    if (
      (b.status === "completed" ||
        b.status === "cancelled" ||
        b.status === "rejected" ||
        b.status === "no_show") &&
      s.role !== "admin"
    ) {
      throw new Error("Завершене, відхилене, скасоване або незаїзне бронювання неможливо змінити");
    }
    const todayIso = toISODate(new Date());
    if (s.role !== "admin") {
      if (status === "completed" && (b.status === "pending" || b.status === "awaiting_payment")) {
        throw new Error("Непідтверджену заявку неможливо перевести у завершене проживання.");
      }
      if ((status === "completed" || status === "no_show") && todayIso < b.to) {
        throw new Error("Підтвердити підсумок проживання можна лише після настання дати виїзду.");
      }
    }
    targetBooking = b;
    travelerName =
      s.users.find((u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid))
        ?.name ?? "Гість";
    const listing = s.listings.find((l) => l.id === b.listingId);
    listingTitle = listing?.title ?? "Об'єкт";

    if (status === "confirmed") {
      if (!listing) throw new Error("Об'єкт не знайдено");
      const merged = getLockedBookingsForAvailability(
        b.listingId,
        s.bookings.filter((x) => x.id !== id),
        id,
      );
      const issue = bookingIssue(listing, merged, b.from, b.to, b.guests);
      if (issue) throw new Error(issue);
    }

    const actor = currentUser(s);
    const statusTs = now();
    const eventType =
      status === "confirmed"
        ? "booking_confirmed"
        : status === "rejected"
          ? "booking_rejected"
          : status === "cancelled"
            ? "booking_cancelled"
            : status === "completed"
              ? "stay_completed"
              : status === "no_show"
                ? "booking_no_show"
                : `status_${status}`;
    updatedBooking = {
      ...b,
      status,
      ...(status === "checked_in" ? { checkedInAt: statusTs } : {}),
      ...(status === "rejected"
        ? {
            rejectionReason: cleanReason || "Відхилено власником",
            refundReason: cleanReason || "Відхилено власником",
          }
        : {}),
      ...(status === "cancelled" && cleanReason ? { refundReason: cleanReason } : {}),
      lifecycleEvents: appendBookingEvent(
        b.lifecycleEvents,
        {
          type: eventType,
          actorRole: s.role ?? "system",
          ...(actor?.id ? { actorId: actor.id } : {}),
          ...(actor?.name ? { actorName: actor.name } : {}),
          note:
            cleanReason ||
            (status === "confirmed"
              ? "Власник підтвердив заявку на бронювання"
              : status === "rejected"
                ? "Власник відхилив заявку"
                : status === "cancelled"
                  ? "Бронювання скасовано"
                  : status === "completed"
                    ? "Проживання завершено"
                    : status === "no_show"
                      ? "Проживання не відбулося"
                      : `Статус змінено на ${status}`),
        },
        statusTs,
      ),
    };

    let next: AppState = {
      ...s,
      bookings: s.bookings.map((x) => (x.id === id ? updatedBooking! : x)),
    };
    if (status === "completed") {
      const accrued = accrueCommissionInState(next, updatedBooking);
      next = accrued.nextState;
      accruedCommission = accrued.createdEntry;
      if (accruedCommission) {
        updatedBooking = {
          ...updatedBooking,
          lifecycleEvents: appendBookingEvent(
            updatedBooking.lifecycleEvents,
            {
              type: "commission_accrued",
              actorRole: "system",
              actorName: "ROVVELA",
              note: `Нараховано комісію ${accruedCommission.commissionAmount} ${accruedCommission.currency} (${accruedCommission.commissionPct}%)`,
            },
            statusTs,
          ),
        };
        next = {
          ...next,
          bookings: next.bookings.map((x) => (x.id === id ? updatedBooking! : x)),
        };
      }
    }
    if (s.role === "admin") {
      auditEntry = makeAuditEntry(s, `Змінено статус бронювання: ${status}`, id);
      next = audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
    }
    return next;
  });

  if (
    (status === "cancelled" || status === "rejected" || status === "no_show") &&
    targetBooking
  ) {
    const freedId = targetBooking.id;
    bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== freedId);
    emitLocks();
  } else if (status === "confirmed" && targetBooking) {
    const bSnap = targetBooking;
    const existingKeys = new Set(bookingLocks.map((lk) => lk.id));
    const added: BookingLock[] = [];
    for (let i = 0; i < bSnap.nights; i += 1) {
      const date = addDays(bSnap.from, i);
      const lockId = `${bSnap.listingId}_${date}`;
      if (!existingKeys.has(lockId)) {
        added.push({
          id: lockId,
          listingId: bSnap.listingId,
          bookingId: bSnap.id,
          date,
          hostUid: bSnap.hostUid ?? bSnap.hostId,
        });
      }
    }
    if (added.length) {
      bookingLocks = [...bookingLocks, ...added];
      emitLocks();
    }
  }

  if (canWriteSupabase() && (updatedBooking || targetBooking)) {
    void persistBookingStatus(
      updatedBooking ?? targetBooking!,
      status,
      travelerName,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити статус бронювання");
      void refreshFromSupabase();
    });
  }

  if (updatedBooking) {
    const bSnap = updatedBooking;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
    if (status === "confirmed") {
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "booking_confirmed",
        title: `Бронювання ${bSnap.id} підтверджено`,
        body: `Власник підтвердив ваше бронювання «${listingTitle}» (${bSnap.from} — ${bSnap.to}). Домовтеся з власником про оплату та деталі заселення напряму.`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_confirmed:traveler:${bSnap.id}`,
      });
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "booking_confirmed",
        title: `Підтверджено бронювання ${bSnap.id}`,
        body: `Ви підтвердили бронювання гостя ${travelerName} на «${listingTitle}» (${bSnap.from} — ${bSnap.to}). Дати заблоковано. Після дати виїзду (${bSnap.to}) підтвердьте, чи відбулося проживання.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_confirmed:host:${bSnap.id}`,
      });
    } else if (status === "rejected") {
      const reasonSuffix = bSnap.rejectionReason ? ` Причина: ${bSnap.rejectionReason}.` : "";
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "booking_rejected",
        title: `Бронювання ${bSnap.id} відхилено`,
        body: `Власник відхилив заявку на «${listingTitle}» (${bSnap.from} — ${bSnap.to}).${reasonSuffix}`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_rejected:traveler:${bSnap.id}`,
      });
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "booking_rejected",
        title: `Заявку ${bSnap.id} відхилено`,
        body: `Заявку від ${travelerName} на «${listingTitle}» (${bSnap.from} — ${bSnap.to}) відхилено. Дати залишилися вільними.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_rejected:host:${bSnap.id}`,
      });
    } else if (status === "cancelled") {
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "booking_cancelled",
        title: `Бронювання ${bSnap.id} скасовано`,
        body: `Бронювання «${listingTitle}» (${bSnap.from} — ${bSnap.to}) скасовано.${cleanReason ? ` Причина: ${cleanReason}.` : ""}`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_cancelled:traveler:${bSnap.id}`,
      });
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "booking_cancelled",
        title: `Бронювання ${bSnap.id} скасовано`,
        body: `Бронювання гостя ${travelerName} на «${listingTitle}» (${bSnap.from} — ${bSnap.to}) скасовано. Дати знову вільні.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_cancelled:host:${bSnap.id}`,
      });
    } else if (status === "completed") {
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "booking_completed",
        title: `Проживання ${bSnap.id} завершено`,
        body: `Ваше проживання у «${listingTitle}» (${bSnap.from} — ${bSnap.to}) завершено. Ви можете залишити відгук про об'єкт.`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_completed:traveler:${bSnap.id}`,
      });
      if (accruedCommission) {
        const entry = accruedCommission as CommissionEntry;
        void emitCommercialNotification({
          userId: bSnap.hostId,
          userUid: bSnap.hostUid ?? bSnap.hostId,
          role: "host",
          event: "commission_accrued",
          title: `Нараховано комісію за ${bSnap.id}`,
          body: `За завершене проживання «${listingTitle}» нараховано комісію ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%). Строк сплати: до ${entry.dueAt}.`,
          emailTo: host?.email,
          link: buildBookingDeepLink("host", bSnap.id, "commissions"),
          bookingId: bSnap.id,
          dedupeKey: `commission_accrued:host:${bSnap.id}`,
        });
      }
    }
  }
};

export const rejectBooking = (id: string, reason?: string) => {
  setBookingStatus(id, "rejected", reason !== undefined ? { reason } : undefined);
};

export const updateProfile = (
  id: string,
  patch: Partial<Pick<User, "name" | "email" | "phone" | "city" | "about" | "avatarUrl" | "notificationPrefs">>,
) => {
  assertVerifiedSession();
  setState((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }));
  if (canWriteSupabase(false) && authSession.uid) {
    const targetId = id === authSession.uid || authSession.isAdmin ? id : authSession.uid;
    const { email: _email, notificationPrefs: _prefs, ...safePatch } = patch;
    void persistUserFields(targetId, { ...safePatch, lastActive: now() }).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти профіль у Supabase");
      void refreshFromSupabase();
    });
  }
};

export function addReview(listingId: string, rating: number, text: string): string {
  assertCommercialWriteAllowed();
  const cleanText = text.trim();
  if (cleanText.length < 3) throw new Error("Напишіть щонайменше кілька слів у відгуку");
  const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
  let reviewId = "";
  let createdReview: Review | null = null;
  let listingHostUid = "";

  setState((s) => {
    const me = currentUser(s);
    const l = s.listings.find((x) => x.id === listingId);
    if (!me || !l) throw new Error("Неможливо залишити відгук");
    const hasCompletedTrip = s.bookings.some(
      (b) => b.listingId === listingId && b.status === "completed" && isTravelerOfRecord(b, me),
    );
    if (!hasCompletedTrip) {
      throw new Error("Відгук можна залишити лише після завершеної поїздки");
    }
    const alreadyReviewed = s.reviews.some(
      (r) =>
        r.listingId === listingId && (r.authorId === me.id || (me.uid && r.authorUid === me.uid)),
    );
    if (alreadyReviewed) {
      throw new Error("Ви вже залишили відгук на цей об'єкт");
    }

    reviewId = uid("rev");
    listingHostUid = l.hostUid ?? l.hostId;
    createdReview = {
      id: reviewId,
      listingId,
      authorId: me.id,
      authorUid: me.uid ?? me.id,
      hostUid: listingHostUid,
      rating: safeRating,
      text: cleanText,
      at: now(),
      status: "published",
      complaint: "",
      hiddenReason: "",
      reply: "",
    };

    const nextReviews = [createdReview, ...s.reviews];
    const visibleForListing = nextReviews.filter(
      (r) => r.listingId === listingId && r.status !== "hidden",
    );
    const totalCount = Math.max(l.reviewsCount + 1, visibleForListing.length);
    const avg =
      l.reviewsCount > 0
        ? Math.round(((l.rating * l.reviewsCount + safeRating) / (l.reviewsCount + 1)) * 10) / 10
        : safeRating;

    return {
      ...s,
      reviews: nextReviews,
      listings: s.listings.map((x) =>
        x.id === listingId ? { ...x, rating: avg, reviewsCount: totalCount } : x,
      ),
    };
  });

  if (canWriteSupabase() && createdReview && listingHostUid) {
    void persistNewReview(createdReview, listingHostUid).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти відгук");
      void refreshFromSupabase();
    });
  }
  return reviewId;
}

export function sendTravelerMessage(listingId: string, text: string): string {
  assertCommercialWriteAllowed();
  const clean = text.trim();
  if (!clean) throw new Error("Введіть повідомлення");
  let threadId = "";
  let activeThread: Thread | null = null;

  setState((s) => {
    const me = currentUser(s);
    const l = s.listings.find((x) => x.id === listingId);
    if (!me || !l) throw new Error("Неможливо надіслати повідомлення");

    const existing = s.threads.find((t) => t.listingId === listingId && isTravelerOfRecord(t, me));
    const msg = { from: "guest" as const, text: clean, at: now() };

    if (existing) {
      threadId = existing.id;
      const nextMessages = [...existing.messages, msg];
      activeThread = { ...existing, unread: true, messages: nextMessages };
      return {
        ...s,
        threads: s.threads.map((t) => (t.id === existing.id ? activeThread! : t)),
      };
    }

    threadId = uid("th");
    activeThread = {
      id: threadId,
      listingId,
      travelerId: me.id,
      travelerUid: me.uid ?? me.id,
      hostId: l.hostId,
      hostUid: l.hostUid ?? l.hostId,
      unread: true,
      messages: [msg],
    };
    return { ...s, threads: [activeThread, ...s.threads] };
  });

  if (canWriteSupabase() && activeThread) {
    void persistThreadMessage(activeThread, "guest", clean).catch((err) =>
      reportAsyncError(err, "Не вдалося надіслати повідомлення"),
    );
  }
  return threadId;
}

export function createTicket(from: "traveler" | "host", subject: string, text: string): string {
  assertCommercialWriteAllowed();
  const cleanSubject = subject.trim();
  const cleanText = text.trim();
  if (cleanSubject.length < 3 || cleanText.length < 5) {
    throw new Error("Вкажіть тему та опис звернення");
  }
  let created: Ticket | null = null;

  setState((s) => {
    const me = currentUser(s);
    if (!me) throw new Error("Увійдіть у профіль для створення звернення");
    const ts = now();
    created = {
      id: `SUP-${Math.floor(400 + Math.random() * 599)}`,
      userId: me.id,
      userUid: me.uid ?? me.id,
      from,
      subject: cleanSubject,
      status: "open",
      updatedAt: ts,
      messages: [{ from: "user", text: cleanText, at: ts }],
    };
    return { ...s, tickets: [created, ...s.tickets] };
  });

  if (canWriteSupabase() && created) {
    void persistNewTicket(created).catch((err) => {
      reportAsyncError(err, "Не вдалося створити звернення");
      void refreshFromSupabase();
    });
  }
  return (created as Ticket | null)?.id ?? "";
}

export function replyUserTicket(id: string, text: string) {
  assertCommercialWriteAllowed();
  const clean = text.trim();
  if (!clean) return;
  let nextPatch: Partial<{ status: Ticket["status"]; messages: Ticket["messages"]; updatedAt: string }> | undefined;

  setState((s) => ({
    ...s,
    tickets: s.tickets.map((t) => {
      if (t.id !== id || t.status === "resolved") return t;
      const updatedAt = now();
      const messages = [...t.messages, { from: "user" as const, text: clean, at: updatedAt }];
      nextPatch = { updatedAt, messages };
      return { ...t, updatedAt, messages };
    }),
  }));

  if (canWriteSupabase() && nextPatch) {
    void persistTicketPatch(id, nextPatch).catch((err) =>
      reportAsyncError(err, "Не вдалося надіслати повідомлення в підтримку"),
    );
  }
}

// ---------- host: wizard ----------
export function emptyForm(): ListingForm {
  return {
    category: null,
    title: "",
    description: "",
    guests: 2,
    sleeps: 2,
    bedrooms: 1,
    beds: 1,
    bathrooms: 1,
    features: [],
    country: "Україна",
    region: "",
    city: "",
    address: "",
    lat: 0,
    lng: 0,
    photos: [],
    amenities: [],
    price: 0,
    currency: "UAH",
    includedGuests: 2,
    extraGuestFee: 0,
    minNights: 1,
    deposit: 0,
    cancellation: "moderate",
    checkIn: "15:00",
    checkOut: "11:00",
    acceptedPaymentMethods: ["cash", "card_to_owner"],
    paymentInstructions: "",
    blockedDates: [],
    seasonal: [],
  };
}

export function normalizeListingForm(raw?: Partial<ListingForm> | null): ListingForm {
  const base = emptyForm();
  if (!raw || typeof raw !== "object") return base;

  const num = (val: unknown, fallback: number): number => {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };
  const str = (val: unknown, fallback: string): string =>
    typeof val === "string" ? val : fallback;

  return {
    ...base,
    category: raw.category ?? base.category,
    title: str(raw.title, base.title),
    description: str(raw.description, base.description),
    guests: Math.max(1, num(raw.guests, base.guests)),
    sleeps: Math.max(1, num(raw.sleeps, base.sleeps)),
    bedrooms: Math.max(0, num(raw.bedrooms, base.bedrooms)),
    beds: Math.max(0, num(raw.beds, base.beds)),
    bathrooms: Math.max(0, num(raw.bathrooms, base.bathrooms)),
    features: Array.isArray(raw.features) ? raw.features.filter((x): x is string => typeof x === "string") : [],
    country: str(raw.country, base.country) || base.country,
    region: str(raw.region, base.region),
    city: str(raw.city, base.city),
    address: str(raw.address, base.address),
    lat: num(raw.lat, base.lat),
    lng: num(raw.lng, base.lng),
    photos: Array.isArray(raw.photos) ? raw.photos.filter((x): x is string => typeof x === "string") : [],
    amenities: Array.isArray(raw.amenities) ? raw.amenities.filter((x): x is string => typeof x === "string") : [],
    price: Math.max(0, num(raw.price, base.price)),
    currency:
      raw.currency === "EUR" || raw.currency === "USD" || raw.currency === "UAH"
        ? raw.currency
        : base.currency,
    includedGuests: Math.max(1, num(raw.includedGuests, base.includedGuests)),
    extraGuestFee: Math.max(0, num(raw.extraGuestFee, base.extraGuestFee)),
    minNights: Math.max(1, num(raw.minNights, base.minNights)),
    deposit: Math.max(0, num(raw.deposit, base.deposit)),
    cancellation:
      raw.cancellation === "flexible" ||
      raw.cancellation === "moderate" ||
      raw.cancellation === "strict"
        ? raw.cancellation
        : base.cancellation,
    checkIn: str(raw.checkIn, base.checkIn) || base.checkIn,
    checkOut: str(raw.checkOut, base.checkOut) || base.checkOut,
    acceptedPaymentMethods:
      Array.isArray(raw.acceptedPaymentMethods) && raw.acceptedPaymentMethods.length > 0
        ? raw.acceptedPaymentMethods
        : (base.acceptedPaymentMethods ?? ["cash", "card_to_owner"]),
    paymentInstructions: str(raw.paymentInstructions, base.paymentInstructions ?? ""),
    blockedDates: Array.isArray(raw.blockedDates)
      ? raw.blockedDates.filter((x): x is string => typeof x === "string")
      : [],
    ...(raw.blockedReasons && typeof raw.blockedReasons === "object"
      ? { blockedReasons: raw.blockedReasons }
      : {}),
    seasonal: Array.isArray(raw.seasonal) ? raw.seasonal : [],
  };
}

let draftSaveTimer: ReturnType<typeof setTimeout> | null = null;
let draftSubmittingInFlight = false;

function shouldPreserveLocalDraft(localDraft: Draft | null, remoteDraft: Draft | null): boolean {
  if (draftSubmittingInFlight || draftSaveTimer !== null) return true;
  if (!localDraft) return false;
  if (!remoteDraft?.form) return false;
  if (localDraft.listingId !== remoteDraft.listingId) {
    if (!remoteDraft.savedAt || !localDraft.savedAt) return true;
    return localDraft.savedAt >= remoteDraft.savedAt;
  }
  if (localDraft.savedAt && (!remoteDraft.savedAt || localDraft.savedAt > remoteDraft.savedAt)) {
    return true;
  }
  return false;
}

export const saveDraft = (draft: Draft) => {
  const stamped = { ...draft, savedAt: now() };
  setState((s) => ({ ...s, draft: stamped }));
  if (canWriteSupabase(false) && authSession.uid) {
    const uidToSave = authSession.uid;
    if (draftSaveTimer) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      void persistDraft(uidToSave, stamped).catch((err) =>
        reportAsyncError(err, "Не вдалося зберегти чернетку у хмарі"),
      );
    }, 800);
  }
};

/** Persists the draft immediately and resolves ONLY after cloud confirmation when Supabase is active. */
export async function saveDraftNow(draft: Draft): Promise<{ synced: "cloud" | "local"; savedAt: string }> {
  const savedAt = now();
  const stamped = { ...draft, savedAt };
  if (draftSaveTimer) {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = null;
  }
  setState((s) => ({ ...s, draft: stamped }));
  if (canWriteSupabase(false) && authSession.uid) {
    await persistDraft(authSession.uid, stamped);
    return { synced: "cloud", savedAt };
  }
  return { synced: "local", savedAt };
}

export const clearDraft = () => {
  if (draftSaveTimer) {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = null;
  }
  setState((s) => ({ ...s, draft: null }));
  if (canWriteSupabase(false) && authSession.uid) {
    void persistDraft(authSession.uid, null).catch(() => {});
  }
};

export function startNewDraft() {
  saveDraft({ listingId: "", step: 1, agreed: false, savedAt: now(), form: emptyForm() });
}

export function editListingAsDraft(id: string, initialStep = 1) {
  if (draftSaveTimer) {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = null;
  }
  let nextDraft: Draft | null = null;
  setState((s) => {
    const l = s.listings.find((x) => x.id === id);
    if (!l || isListingDeleted(l)) return s;
    assertCanManageListing(s, l);
    if (l.status === "blocked" && !isAdminActor(s)) {
      throw new Error("Заблоковане оголошення може змінити або відновити лише адміністратор");
    }
    const {
      id: _i,
      status: _s,
      isDemo: _d,
      isTest: _t,
      hostId: _h,
      hostUid: _hu,
      pausedBy: _p,
      moderationNote: _m,
      rating: _r,
      reviewsCount: _c,
      views: _v,
      createdAt: _ca,
      updatedAt: _u,
      history: _hi,
      commissionOverridePct: _co,
      deletedAt: _del,
      icalExportToken: _iet,
      icalExportTokenRotatedAt: _ietr,
      icalFeeds: _ifd,
      icalBlocks: _iblk,
      ...form
    } = l;
    const clampedStep = Math.max(1, Math.min(9, Math.round(initialStep)));
    nextDraft = {
      listingId: id,
      step: clampedStep,
      agreed: false,
      savedAt: now(),
      form: normalizeListingForm(form),
    };
    return { ...s, draft: nextDraft };
  });
  if (nextDraft && canWriteSupabase(false) && authSession.uid) {
    void persistDraft(authSession.uid, nextDraft).catch(() => {});
  }
}

/**
 * Validates and submits the draft.
 * Valid listings without safety flags auto-publish immediately ("published").
 * Suspicious listings (or listings under admin hold / strict pre-moderation)
 * are automatically routed to manual review ("moderation") with clear reasons.
 */
export function getCurrentHostAgreementVersion(s: Pick<AppState, "legalDocs"> = getState()): string {
  const docs = getLegalDocList(s.legalDocs);
  return docs.find((d) => d.slug === "host-terms")?.version ?? CURRENT_HOST_LEGAL_VERSION;
}

export function hasAcceptedCurrentHostAgreement(
  user: User | null | undefined,
  legalDocs: LegalDocument[] = getState().legalDocs,
): boolean {
  if (!user) return false;
  const activeVersion = getCurrentHostAgreementVersion({ legalDocs });
  return Boolean(user.hostTermsVersion && user.hostTermsVersion === activeVersion);
}

function executeSubmitDraft(options?: {
  deferClearDraft?: boolean;
  draftOverride?: Draft;
}): {
  listingId: string;
  savedListing: Listing | null;
  isNew: boolean;
  createdNotice: HostNotice | null;
  previousState: { listing?: Listing; draft: Draft | null } | null;
} {
  assertCommercialWriteAllowed();
  if (draftSaveTimer) {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = null;
  }
  let listingId = "";
  let savedListing: Listing | null = null;
  let isNew = false;
  let createdNotice: HostNotice | null = null;
  let previousState: { listing?: Listing; draft: Draft | null } | null = null;

  setState((s) => {
    const d = options?.draftOverride ?? s.draft;
    if (!d) {
      throw new Error("Заповніть обов’язкові поля та погодьтеся з правилами");
    }
    const form = normalizeListingForm(d.form);
    if (!form.category || !d.agreed || validateForm(form, s.settings).length) {
      throw new Error("Заповніть обов’язкові поля та погодьтеся з правилами");
    }
    const me = currentUser(s);
    const adminActor = isAdminActor(s);
    if (!adminActor && me && !hasAcceptedCurrentHostAgreement(me, s.legalDocs)) {
      throw new Error(
        `Перед публікацією оголошення необхідно прийняти актуальні «Умови співпраці власника з ROVVELA» (версія v${getCurrentHostAgreementVersion(s)}).`,
      );
    }
    const hostId = me?.id ?? (isTestEnvironment() ? DEMO_ACCOUNT.host : "");
    if (!hostId) {
      throw new Error("Увійдіть у профіль, щоб опублікувати об'єкт");
    }
    const hostUid = me?.uid ?? authSession.uid ?? hostId;

    const existing = d.listingId ? s.listings.find((x) => x.id === d.listingId) : undefined;
    if (d.listingId) {
      if (!existing) throw new Error("Об'єкт не знайдено");
      assertCanManageListing(s, existing);
      if (existing.status === "blocked" && !adminActor) {
        throw new Error("Заблоковане оголошення може відновити лише адміністратор");
      }
    }

    const safety = evaluateListingSafety(form, s.settings, {
      existingListings: s.listings,
      ...(d.listingId ? { editingListingId: d.listingId } : {}),
    });

    const requiresAdminRecheck =
      Boolean(existing) &&
      !adminActor &&
      (existing!.status === "rejected" ||
        existing!.status === "needs_fixes" ||
        (existing!.status === "paused" && existing!.pausedBy === "admin"));

    const status: ListingStatus =
      adminActor && existing
        ? existing.status === "published" || existing.status === "paused" || existing.status === "archived"
          ? existing.status
          : "published"
        : requiresAdminRecheck
          ? "moderation"
          : safety.status;
    const noteParts: string[] = [];
    if (!safety.passed && safety.reasons.length > 0) {
      noteParts.push(`Автоматична перевірка безпеки: ${safety.reasons.join("; ")}`);
    }
    if (requiresAdminRecheck) {
      noteParts.push("Повторна перевірка після рішення адміністратора");
    }
    if (status === "moderation" && noteParts.length === 0 && s.settings.premoderation) {
      noteParts.push("Увімкнено обов’язкову ручну премодерацію платформи");
    }
    const moderationNote = status === "moderation" ? noteParts.join(". ") : "";

    const isAdminEditingOtherListing = Boolean(adminActor && existing);
    const entry = {
      at: now(),
      actor: adminActor ? (me?.name ?? "Адміністратор") : (me?.name ?? "Власник"),
      action: isAdminEditingOtherListing
        ? "Адміністратор відредагував параметри об'єкта"
        : status === "published"
          ? d.listingId
            ? "Оновлено та автоматично опубліковано"
            : "Об'єкт створено та автоматично опубліковано"
          : d.listingId
            ? "Оновлено та направлено на перевірку безпеки"
            : "Об'єкт створено та направлено на перевірку безпеки",
      note: moderationNote,
    };

    previousState = {
      ...(existing ? { listing: existing } : {}),
      draft: d,
    };

    let listings: Listing[];
    if (d.listingId && existing) {
      listingId = d.listingId;
      isNew = false;
      listings = s.listings.map((l) => {
        if (l.id !== d.listingId) return l;
        savedListing = {
          ...l,
          ...form,
          // Strictly preserve original owner & listing identity
          id: l.id,
          hostId: l.hostId,
          ...(l.hostUid ? { hostUid: l.hostUid } : {}),
          category: form.category as CategoryId,
          status,
          pausedBy: status === "paused" ? l.pausedBy : "",
          moderationNote,
          updatedAt: now(),
          history: [...(Array.isArray(l.history) ? l.history : []), entry],
        };
        return savedListing;
      });
    } else {
      listingId = uid("l");
      isNew = true;
      savedListing = {
        ...form,
        category: form.category as CategoryId,
        id: listingId,
        status,
        hostId,
        hostUid,
        pausedBy: "",
        moderationNote,
        rating: 0,
        reviewsCount: 0,
        views: 0,
        createdAt: now(),
        updatedAt: now(),
        history: [entry],
      };
      listings = [savedListing, ...s.listings];
    }

    const targetHostId = existing ? existing.hostId : hostId;
    const targetHostUid = existing ? (existing.hostUid ?? existing.hostId) : hostUid;
    const noticeText = isAdminEditingOtherListing
      ? `Адміністратор оновив дані об'єкта «${form.title}»`
      : status === "published"
        ? `«${form.title}» автоматично опубліковано та доступне в каталозі`
        : `«${form.title}» направлено на перевірку безпеки${safety.reasons[0] ? `: ${safety.reasons[0]}` : ""}`;
    createdNotice = createNoticeRecord(targetHostId, targetHostUid, noticeText);
    const baseNext = notify(
      { ...s, listings, ...(options?.deferClearDraft ? {} : { draft: null }) },
      targetHostId,
      createdNotice.text,
      createdNotice,
    );
    if (isAdminEditingOtherListing) {
      return audit(
        baseNext,
        `Адміністратор відредагував об'єкт «${form.title}»`,
        listingId,
        "success",
      );
    }
    return baseNext;
  });

  return { listingId, savedListing, isNew, createdNotice, previousState };
}

export function submitDraft(): string {
  const { listingId, savedListing, isNew, createdNotice } = executeSubmitDraft();
  if (canWriteSupabase() && savedListing && createdNotice) {
    void persistListing(savedListing, isNew, createdNotice).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти об'єкт у Supabase");
      void refreshFromSupabase();
    });
    if (authSession.uid) {
      void persistDraft(authSession.uid, null).catch(() => {});
    }
  }
  return listingId;
}

/**
 * Validates, applies, and awaits Supabase persistence when active so the wizard
 * confirms changes only after PostgreSQL commit (preserving edits if save fails).
 */
export async function submitDraftAsync(
  draftOverride?: Draft,
  options?: { onBeforeClearDraft?: () => void },
): Promise<string> {
  draftSubmittingInFlight = true;
  try {
    const { listingId, savedListing, isNew, createdNotice, previousState } =
      executeSubmitDraft({
        deferClearDraft: true,
        ...(draftOverride ? { draftOverride } : {}),
      });
    if (canWriteSupabase() && savedListing && createdNotice) {
      try {
        await persistListing(savedListing, isNew, createdNotice);
        if (authSession.uid) {
          await persistDraft(authSession.uid, null).catch(() => {});
        }
      } catch (err) {
        // Restore draft so the host does not lose unsaved edits on persistence failure
        if (previousState) {
          setState((s) => ({
            ...s,
            draft: previousState.draft,
            listings: isNew
              ? s.listings.filter((l) => l.id !== listingId)
              : previousState.listing
                ? s.listings.map((l) => (l.id === listingId ? previousState.listing! : l))
                : s.listings,
          }));
        }
        const message =
          err instanceof Error && err.message.trim()
            ? err.message
            : "Не вдалося зберегти об'єкт у Supabase";
        throw new Error(message);
      }
    }
    if (draftSaveTimer) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = null;
    }
    options?.onBeforeClearDraft?.();
    setState((s) => ({ ...s, draft: null }));
    return listingId;
  } finally {
    draftSubmittingInFlight = false;
  }
}

export function reportListing(listingId: string, reason: string): string {
  assertCommercialWriteAllowed();
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new Error("Опишіть причину скарги (щонайменше 5 символів)");
  }
  const s = getState();
  const listing = s.listings.find((l) => l.id === listingId);
  if (!listing) throw new Error("Об'єкт не знайдено");
  const fromRole = s.role === "host" ? "host" : "traveler";
  return createTicket(fromRole, `Скарга на оголошення [${listing.id}]: ${listing.title}`, cleanReason);
}

// ---------- host: listings ----------
export const hostPause = (id: string, pause: boolean) => {
  assertCommercialWriteAllowed();
  let updated: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) return s;
    assertCanManageListing(s, target);
    return patchListing(s, id, (l) => {
      if (pause && l.status !== "published") return l;
      if (!pause && !(l.status === "paused" && l.pausedBy === "host")) return l;
      updated = {
        ...l,
        status: pause ? "paused" : "published",
        pausedBy: pause ? "host" : "",
        updatedAt: now(),
        history: [
          ...l.history,
          {
            at: now(),
            actor: "Власник",
            action: pause ? "Власник призупинив публікацію" : "Власник відновив публікацію",
            note: "",
          },
        ],
      };
      return updated;
    });
  });
  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) =>
      reportAsyncError(err, "Не вдалося оновити статус об'єкта"),
    );
  }
};

export const archiveListing = (id: string, archive: boolean): Promise<void> => {
  assertCommercialWriteAllowed();
  let updated: Listing | undefined;
  let prevSnapshot: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target || isListingDeleted(target)) return s;
    assertCanManageListing(s, target);
    const adminActor = isAdminActor(s);
    if (!adminActor && target.status === "blocked") {
      throw new Error("Заблоковане оголошення може змінити або відновити лише адміністратор");
    }
    if (!adminActor && !archive && target.status === "paused" && target.pausedBy === "admin") {
      throw new Error("Оголошення призупинено адміністратором і потребує перевірки перед відновленням");
    }
    if (archive) {
      const activeBookings = s.bookings.filter(
        (b) =>
          b.listingId === id &&
          !b.isTest &&
          ["pending", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status),
      );
      if (activeBookings.length > 0) {
        throw new Error(
          `Неможливо перемістити в архів об'єкт із активними бронюваннями (${activeBookings.length} шт.). Спочатку завершіть або скасуйте їх.`,
        );
      }
    }
    prevSnapshot = target;
    return patchListing(s, id, (l) => {
      const nextStatus: ListingStatus = archive ? "archived" : "published";
      updated = {
        ...l,
        status: nextStatus,
        pausedBy: "",
        updatedAt: now(),
        history: [
          ...l.history,
          {
            at: now(),
            actor: adminActor ? "Адміністратор" : "Власник",
            action: archive ? "Об'єкт переміщено в архів" : "Об'єкт відновлено з архіву",
            note: "",
          },
        ],
      };
      return updated;
    });
  });
  if (updated && canWriteSupabase()) {
    return persistArchiveListing(id, archive).catch(async (err) => {
      if (prevSnapshot) {
        setState((s) => patchListing(s, id, () => prevSnapshot!));
      }
      reportAsyncError(err, "Не вдалося оновити архівний статус об'єкта");
      await refreshFromSupabase();
      throw err;
    });
  }
  return Promise.resolve();
};

export const deleteListing = (id: string): Promise<void> => {
  assertCommercialWriteAllowed();
  let asAdmin = Boolean(authSession.isAdmin);
  let removed = false;
  let prevListing: Listing | undefined;
  let clearedDraft = false;
  let auditEntry: AuditEntry | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) return s;
    assertCanManageListing(s, target);
    asAdmin = isAdminActor(s);
    if (!target.isDemo) {
      const activeBookings = s.bookings.filter(
        (b) =>
          b.listingId === id &&
          !b.isTest &&
          ["pending", "confirmed", "checked_in", "awaiting_stay_confirmation"].includes(b.status),
      );
      if (activeBookings.length > 0) {
        throw new Error(
          `Неможливо видалити об'єкт із активними бронюваннями (${activeBookings.length} шт.). Спочатку завершіть або скасуйте їх.`,
        );
      }
    }
    prevListing = target;
    removed = true;
    deletedListingIds.add(id);
    clearedDraft = s.draft?.listingId === id;
    const next: AppState = {
      ...s,
      listings: s.listings.filter((l) => l.id !== id),
      favorites: s.favorites.filter((fid) => fid !== id),
      draft: clearedDraft ? null : s.draft,
    };
    if (asAdmin) {
      auditEntry = makeAuditEntry(next, "Видалено об'єкт", target.title);
      return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
    }
    return next;
  });
  if (removed && canWriteSupabase()) {
    return persistDeleteListing(id, { asAdmin })
      .then(() => {
        if (clearedDraft && authSession.uid) {
          void persistDraft(authSession.uid, null).catch(() => {});
        }
        if (auditEntry && authSession.uid) {
          void persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
        }
      })
      .catch(async (err) => {
        deletedListingIds.delete(id);
        if (prevListing) {
          setState((s) => ({
            ...s,
            listings: s.listings.some((l) => l.id === id) ? s.listings : [prevListing!, ...s.listings],
          }));
        }
        reportAsyncError(err, "Не вдалося видалити об'єкт");
        await refreshFromSupabase();
        throw err;
      });
  }
  return Promise.resolve();
};

export const toggleBlockedDate = (id: string, date: string, reason?: string) => {
  assertCommercialWriteAllowed();
  if (!isValidISODate(date)) {
    throw new Error("Некоректний формат дати");
  }
  let updated: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) return s;
    assertCanManageListing(s, target);
    const bookedConflicts = findBookedConflictsInDates(id, s.bookings, [date], {
      includeTest: Boolean(target.isTest),
    });
    if (bookedConflicts.length > 0) {
      throw new Error(
        "Цю дату вже зайнято підтвердженим бронюванням — її не можна відкрити або перекрити вручну.",
      );
    }
    const cleanReason = (reason ?? "").trim();
    return patchListing(s, id, (l) => {
      const isCurrentlyBlocked = l.blockedDates.includes(date);
      const nextReasons: Record<string, string> = { ...(l.blockedReasons ?? {}) };
      if (isCurrentlyBlocked) {
        delete nextReasons[date];
      } else if (cleanReason) {
        nextReasons[date] = cleanReason;
      }
      updated = {
        ...l,
        updatedAt: now(),
        blockedDates: isCurrentlyBlocked
          ? l.blockedDates.filter((d) => d !== date)
          : [...l.blockedDates, date].sort(),
        blockedReasons: nextReasons,
      };
      return updated;
    });
  });
  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити календар");
      void refreshFromSupabase();
    });
  }
};

/**
 * Bulk-blocks or bulk-unblocks an arbitrary set of dates (period, full month, multiple months,
 * or partial reopening inside a closed month).
 * Confirmed bookings are ALWAYS preserved and returned in `skippedBooked` so the owner sees a clear warning.
 */
export function setBlockedDatesBatch(
  id: string,
  dates: string[],
  action: "block" | "unblock",
  reason?: string,
): { changed: string[]; skippedBooked: string[] } {
  assertCommercialWriteAllowed();
  const uniqueValidDates = Array.from(new Set(dates.filter((d) => isValidISODate(d)))).sort();
  if (uniqueValidDates.length === 0) {
    return { changed: [], skippedBooked: [] };
  }

  let updated: Listing | undefined;
  let changed: string[] = [];
  let skippedBooked: string[] = [];

  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);

    const bookedConflicts = new Set(
      findBookedConflictsInDates(id, s.bookings, uniqueValidDates, {
        includeTest: Boolean(target.isTest),
      }),
    );
    skippedBooked = uniqueValidDates.filter((d) => bookedConflicts.has(d));
    const eligible = uniqueValidDates.filter((d) => !bookedConflicts.has(d));
    if (eligible.length === 0) return s;

    const cleanReason = (reason ?? "").trim();
    return patchListing(s, id, (l) => {
      const blockedSet = new Set(l.blockedDates);
      const nextReasons: Record<string, string> = { ...(l.blockedReasons ?? {}) };
      const touched: string[] = [];

      if (action === "block") {
        for (const d of eligible) {
          const prevReason = nextReasons[d] ?? "";
          if (!blockedSet.has(d) || (cleanReason && prevReason !== cleanReason)) {
            touched.push(d);
          }
          blockedSet.add(d);
          if (cleanReason) {
            nextReasons[d] = cleanReason;
          }
        }
      } else {
        for (const d of eligible) {
          if (blockedSet.has(d)) {
            blockedSet.delete(d);
            delete nextReasons[d];
            touched.push(d);
          }
        }
      }

      changed = touched;
      if (touched.length === 0) return l;

      updated = {
        ...l,
        updatedAt: now(),
        blockedDates: Array.from(blockedSet).sort(),
        blockedReasons: nextReasons,
      };
      return updated;
    });
  });

  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити доступність календаря");
      void refreshFromSupabase();
    });
  }

  return { changed, skippedBooked };
}

/** Updates the listing's standard nightly price for future bookings without touching existing bookings. */
export const setBasePrice = (id: string, price: number) => {
  assertCommercialWriteAllowed();
  const cleanPrice = Math.round(Number(price));
  if (!Number.isFinite(cleanPrice) || cleanPrice < 1) {
    throw new Error("Ціна за ніч має бути додатною сумою");
  }
  let updated: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) return s;
    assertCanManageListing(s, target);
    return patchListing(s, id, (l) => {
      updated = { ...l, updatedAt: now(), price: cleanPrice };
      return updated;
    });
  });
  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити стандартну ціну");
      void refreshFromSupabase();
    });
  }
};

export const setSeasonal = (id: string, seasonal: SeasonalPrice[]) => {
  assertCommercialWriteAllowed();
  let updated: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) return s;
    assertCanManageListing(s, target);
    return patchListing(s, id, (l) => {
      updated = { ...l, updatedAt: now(), seasonal };
      return updated;
    });
  });
  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти сезонні ціни");
      void refreshFromSupabase();
    });
  }
};

/** Adds or updates a single-date (`from === to`) or period (`from <= to`) custom price rule. */
export function upsertSeasonalPrice(
  id: string,
  entry: { id?: string; from: string; to: string; price: number; label?: string },
): SeasonalPrice {
  assertCommercialWriteAllowed();
  if (!isValidISODate(entry.from) || !isValidISODate(entry.to) || entry.from > entry.to) {
    throw new Error("Вкажіть коректну дату або період (початок не може бути пізніше кінця)");
  }
  const cleanPrice = Math.round(Number(entry.price));
  if (!Number.isFinite(cleanPrice) || cleanPrice < 1) {
    throw new Error("Ціна за ніч має бути додатною сумою");
  }
  const cleanLabel = entry.label?.trim();
  const nextRule: SeasonalPrice = {
    id: entry.id || uid("sp"),
    from: entry.from,
    to: entry.to,
    price: cleanPrice,
    ...(cleanLabel ? { label: cleanLabel } : {}),
  };

  let updated: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);
    return patchListing(s, id, (l) => {
      // Replace existing rule with same ID or exact same [from, to] interval
      const filtered = l.seasonal.filter(
        (sp) => sp.id !== nextRule.id && !(sp.from === nextRule.from && sp.to === nextRule.to),
      );
      updated = {
        ...l,
        updatedAt: now(),
        seasonal: [...filtered, nextRule].sort((a, b) => a.from.localeCompare(b.from)),
      };
      return updated;
    });
  });

  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти ціну на обрані дати");
      void refreshFromSupabase();
    });
  }

  return nextRule;
}

export const setMinNights = (id: string, minNights: number) => {
  assertCommercialWriteAllowed();
  const safeMin = Math.max(1, Math.min(90, Math.round(Number(minNights) || 1)));
  let updated: Listing | undefined;
  setState((s) => {
    const target = s.listings.find((x) => x.id === id);
    if (!target) return s;
    assertCanManageListing(s, target);
    return patchListing(s, id, (l) => {
      updated = { ...l, updatedAt: now(), minNights: safeMin };
      return updated;
    });
  });
  if (canWriteSupabase() && updated) {
    void persistListing(updated, false).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти мінімальний термін");
      void refreshFromSupabase();
    });
  }
};

export const markNoticesRead = (hostId: string) => {
  const idsToMark: string[] = [];
  setState((s) => {
    const me = currentUser(s);
    const nextNotices = s.notices.map((n) => {
      const match =
        n.hostId === hostId ||
        (me && (n.hostUid === me.uid || n.hostUid === me.id || n.hostId === me.id));
      if (match && !n.read) idsToMark.push(n.id);
      return match ? { ...n, read: true } : n;
    });
    const nextNotifs = s.notifications.map((n) => {
      const match =
        n.userId === hostId ||
        (me && (n.userUid === me.uid || n.userUid === me.id || n.userId === me.id));
      if (match && !n.read && !idsToMark.includes(n.id)) idsToMark.push(n.id);
      return match ? { ...n, read: true } : n;
    });
    return { ...s, notices: nextNotices, notifications: nextNotifs };
  });
  if (canWriteSupabase() && idsToMark.length) {
    void persistNotificationsRead(idsToMark).catch((err) =>
      reportAsyncError(err, "Не вдалося позначити сповіщення"),
    );
  }
};


export const sendThreadMessage = (
  threadId: string,
  text: string,
  sender?: "guest" | "host",
) => {
  assertCommercialWriteAllowed();
  const clean = text.trim();
  if (!clean) return;
  let targetThread: Thread | undefined;
  let resolvedSender: "guest" | "host" = sender ?? "host";
  setState((s) => {
    const me = currentUser(s);
    return {
      ...s,
      threads: s.threads.map((t) => {
        if (t.id !== threadId) return t;
        const isGuestParty = Boolean(
          me && (t.travelerId === me.id || (me.uid && t.travelerUid === me.uid)),
        );
        const isHostParty = Boolean(
          me && (t.hostId === me.id || (me.uid && t.hostUid === me.uid)),
        );
        resolvedSender = sender ?? (isHostParty && !isGuestParty ? "host" : isGuestParty ? "guest" : "host");
        const nextMessages = [...t.messages, { from: resolvedSender, text: clean, at: now() }];
        targetThread = { ...t, unread: resolvedSender === "guest", messages: nextMessages };
        return targetThread;
      }),
    };
  });
  if (canWriteSupabase() && targetThread) {
    void persistThreadMessage(targetThread, resolvedSender, clean).catch((err) => {
      reportAsyncError(err, "Не вдалося надіслати повідомлення");
      void refreshFromSupabase();
    });
  }
};

export const markThreadRead = (threadId: string) => {
  setState((s) => ({
    ...s,
    threads: s.threads.map((t) => (t.id === threadId ? { ...t, unread: false } : t)),
  }));
  if (canWriteSupabase()) {
    void persistThreadRead(threadId).catch(() => {});
  }
};

export const replyReview = (id: string, reply: string) => {
  assertCommercialWriteAllowed();
  setState((s) => ({ ...s, reviews: s.reviews.map((r) => (r.id === id ? { ...r, reply } : r)) }));
  if (canWriteSupabase()) {
    void persistReviewPatch(id, { reply }).catch((err) => {
      reportAsyncError(err, "Не вдалося надіслати відповідь");
      void refreshFromSupabase();
    });
  }
};

export const flagReview = (id: string, complaint: string) => {
  assertCommercialWriteAllowed();
  setState((s) => ({
    ...s,
    reviews: s.reviews.map((r) =>
      r.id === id ? { ...r, status: "flagged" as const, complaint } : r,
    ),
  }));
  if (canWriteSupabase()) {
    void persistReviewPatch(id, { status: "flagged", complaint }).catch((err) => {
      reportAsyncError(err, "Не вдалося надіслати скаргу");
      void refreshFromSupabase();
    });
  }
};

// ---------- admin ----------
export function moderate(id: string, decision: Decision, note: string) {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let updated: Listing | undefined;
  let notice: HostNotice | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const l = s.listings.find((x) => x.id === id);
    if (!l) return s;
    const d = DECISIONS[decision];
    if (d.needsReason && note.trim().length < 5) return s;
    const actor = currentUser(s)?.name ?? "Модератор";
    let next = patchListing(s, id, (x) => {
      updated = {
        ...x,
        status: d.status,
        pausedBy: decision === "pause" ? "admin" : "",
        moderationNote: d.needsReason ? note : "",
        updatedAt: now(),
        history: [...x.history, { at: now(), actor, action: d.action, note }],
      };
      return updated;
    });
    notice = createNoticeRecord(
      l.hostId,
      l.hostUid ?? l.hostId,
      `${d.action}: «${l.title}»${note ? ` — ${note}` : ""}`,
    );
    next = notify(next, l.hostId, notice.text, notice);
    auditEntry = makeAuditEntry(next, d.action, l.title);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && updated) {
    void persistListing(updated, false, notice, auditEntry, authSession.uid ?? undefined).catch(
      (err) => reportAsyncError(err, "Не вдалося зберегти рішення модерації"),
    );
  }
}

export const adminUpdateListing = (
  id: string,
  patch: Partial<
    Pick<
      Listing,
      | "title"
      | "description"
      | "category"
      | "region"
      | "city"
      | "address"
      | "price"
      | "guests"
      | "bedrooms"
      | "beds"
      | "bathrooms"
      | "minNights"
    >
  >,
) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  if (patch.title !== undefined && patch.title.trim().length < 3) {
    throw new Error("Назва об'єкта повинна містити щонайменше 3 символи");
  }
  if (patch.price !== undefined && (!Number.isFinite(patch.price) || patch.price < 1)) {
    throw new Error("Ціна за ніч повинна бути додатною сумою");
  }
  if (patch.guests !== undefined && (!Number.isFinite(patch.guests) || patch.guests < 1)) {
    throw new Error("Кількість гостей повинна бути не менше 1");
  }
  let updated: Listing | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const l = s.listings.find((x) => x.id === id);
    if (!l) return s;
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const next = patchListing(s, id, (x) => {
      updated = {
        ...x,
        ...patch,
        ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
        ...(patch.city !== undefined ? { city: patch.city.trim() } : {}),
        ...(patch.address !== undefined ? { address: patch.address.trim() } : {}),
        ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
        ...(patch.price !== undefined ? { price: Math.round(patch.price) } : {}),
        updatedAt: now(),
        history: [
          ...x.history,
          {
            at: now(),
            actor,
            action: "Адміністратор відредагував дані",
            note: Object.keys(patch).join(", "),
          },
        ],
      };
      return updated;
    });
    auditEntry = makeAuditEntry(next, "Відредаговано дані об'єкта", updated?.title ?? l.title);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && updated) {
    void persistListing(updated, false, undefined, auditEntry, authSession.uid ?? undefined).catch(
      (err) => {
        reportAsyncError(err, "Не вдалося оновити дані об'єкта");
        void refreshFromSupabase();
      },
    );
  }
};

/**
 * Safely deletes an erroneous or test booking as admin.
 * Strictly protects completed stays, active stays (must cancel first), and real financial history.
 */
export const adminDeleteBooking = (bookingId: string, reason = ""): Promise<void> => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let prevBooking: Booking | undefined;
  let removed = false;
  let auditEntry: AuditEntry | undefined;
  const cleanReason = reason.trim();

  setState((s) => {
    const target = s.bookings.find((b) => b.id === bookingId);
    if (!target) {
      throw new Error("Бронювання не знайдено");
    }

    if (!target.isTest) {
      if (target.status === "completed" || target.status === "early_checkout") {
        throw new Error(
          "Завершені реальні проживання не можна видаляти, щоб не порушити фінансову історію та комісійний облік.",
        );
      }
      if (
        target.status === "confirmed" ||
        target.status === "checked_in" ||
        target.status === "awaiting_stay_confirmation"
      ) {
        throw new Error(
          "Активне бронювання спочатку потрібно скасувати (щоб звільнити дати та повідомити сторони), і лише потім за потреби видалити як помилкове.",
        );
      }
      const hasRealPayment = s.payments.some(
        (p) => p.bookingId === bookingId && !p.isTest && p.status === "success",
      );
      if (hasRealPayment) {
        throw new Error(
          "Неможливо видалити бронювання з підтвердженою онлайн-оплатою. Зберігайте фінансову історію.",
        );
      }
      const hasRealCommission = (s.commissionEntries ?? []).some(
        (c) =>
          c.bookingId === bookingId &&
          !c.isTest &&
          (c.paidAmount > 0 || c.commissionAmount > 0),
      );
      if (hasRealCommission) {
        throw new Error(
          "Неможливо видалити бронювання із нарахованою або оплаченою комісією платформи.",
        );
      }
    }

    prevBooking = target;
    removed = true;
    const next: AppState = {
      ...s,
      bookings: s.bookings.filter((b) => b.id !== bookingId),
      commissionEntries: (s.commissionEntries ?? []).filter(
        (c) => c.bookingId !== bookingId || (!target.isTest && c.paidAmount > 0),
      ),
    };
    auditEntry = makeAuditEntry(
      next,
      target.isTest ? "Видалено тестове бронювання" : "Видалено помилкове бронювання",
      `${bookingId}${cleanReason ? ` — ${cleanReason}` : ""}`,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (removed) {
    bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
    emitLocks();
  }

  if (removed && canWriteSupabase()) {
    return persistAdminDeleteBooking(bookingId, auditEntry, authSession.uid ?? undefined).catch(
      async (err) => {
        if (prevBooking) {
          setState((s) => ({
            ...s,
            bookings: s.bookings.some((b) => b.id === bookingId)
              ? s.bookings
              : [prevBooking!, ...s.bookings],
          }));
        }
        reportAsyncError(err, "Не вдалося видалити бронювання");
        await refreshFromSupabase();
        throw err;
      },
    );
  }
  return Promise.resolve();
};

/**
 * Primary Administrator only: grants or revokes standard administrator access for a registered user.
 * - Only the Primary Admin can appoint or demote administrators.
 * - The Primary Admin account itself and the caller's own account can never be demoted.
 * - Appointed admins receive full standard admin capabilities (`role: "admin"`, `canHost: true`).
 */
export async function setUserAdminRole(
  userId: string,
  makeAdmin: boolean,
  reason = "",
  permissions?: AdminPermissions,
): Promise<void> {
  assertCommercialWriteAllowed({ adminOnly: true });
  if (!isCurrentUserPrimaryAdmin(getState(), authSession)) {
    throw new Error(
      "Лише головний адміністратор має право призначати або знімати роль адміністратора.",
    );
  }

  let prevUser: User | undefined;
  let nextRole: Role = "traveler";
  let nextCanHost = false;
  let nextAdminPermissions: AdminPermissions | undefined;
  let nextActivity: User["activity"] | undefined;
  let auditEntry: AuditEntry | undefined;
  const cleanReason = reason.trim();

  setState((s) => {
    const target = s.users.find((u) => u.id === userId || u.uid === userId);
    if (!target) {
      throw new Error("Користувача не знайдено.");
    }
    const me = currentUser(s);
    const actorId = authSession.uid ?? me?.id;
    const perm = canActorManageTargetAdmin(true, actorId, target);
    if (!perm.allowed) {
      throw new Error(perm.reason ?? "Неможливо змінити роль цього облікового запису.");
    }
    if (makeAdmin) {
      if (target.status === "blocked") {
        throw new Error(
          "Спочатку розблокуйте користувача перед призначенням адміністратором.",
        );
      }
      if (target.role === "admin") {
        throw new Error("Цей користувач уже має роль адміністратора.");
      }
      nextRole = "admin";
      nextCanHost = true;
      nextAdminPermissions = normalizeAdminPermissions(permissions ?? null, false);
    } else {
      if (target.role !== "admin") {
        throw new Error("Цей користувач не є адміністратором.");
      }
      const uidMatch = target.uid ?? target.id;
      const hasActiveListings = s.listings.some(
        (l) => !isListingDeleted(l) && (l.hostId === target.id || l.hostUid === uidMatch),
      );
      nextRole = hasActiveListings ? "host" : "traveler";
      nextCanHost = hasActiveListings;
      nextAdminPermissions = undefined;
    }

    prevUser = target;
    const note = makeAdmin
      ? `Призначено адміністратором ROVVELA${cleanReason ? `: ${cleanReason}` : ""}`
      : `Знято роль адміністратора${cleanReason ? `: ${cleanReason}` : ""}`;
    nextActivity = [{ at: now(), text: note }, ...target.activity];

    const nextState: AppState = {
      ...s,
      users: s.users.map((u) => {
        if (u.id !== target.id) return u;
        const updatedUser: User = {
          ...u,
          role: nextRole,
          canHost: nextCanHost,
          activity: nextActivity ?? u.activity,
        };
        if (makeAdmin && nextAdminPermissions) {
          updatedUser.adminPermissions = nextAdminPermissions;
        } else {
          delete updatedUser.adminPermissions;
        }
        return updatedUser;
      }),
    };
    auditEntry = makeAuditEntry(
      nextState,
      makeAdmin ? "Призначено адміністратора" : "Знято роль адміністратора",
      `${target.name} (${target.email})${cleanReason ? ` — ${cleanReason}` : ""}`,
    );
    return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (prevUser && canWriteSupabase()) {
    const snapshot = prevUser;
    try {
      const remote = await requestAdminManageAction({
        userId: snapshot.id,
        action: makeAdmin ? "grant" : "revoke",
        ...(makeAdmin && nextAdminPermissions ? { permissions: nextAdminPermissions } : {}),
        ...(cleanReason ? { reason: cleanReason } : {}),
      });
      if (!remote.persistedByServer) {
        await persistUserFields(snapshot.id, {
          role: nextRole,
          canHost: nextCanHost,
          adminPermissions: makeAdmin ? (nextAdminPermissions ?? FULL_ADMIN_PERMISSIONS) : null,
          ...(nextActivity ? { activity: nextActivity } : {}),
        });
        if (auditEntry && authSession.uid) {
          void persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
        }
      }
    } catch (err) {
      setState((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === snapshot.id ? snapshot : u)),
      }));
      reportAsyncError(
        err,
        makeAdmin
          ? "Не вдалося призначити адміністратора"
          : "Не вдалося зняти роль адміністратора",
      );
      await refreshFromSupabase();
      throw err;
    }
  }
}

/**
 * Primary Administrator only: appoints a registered user as administrator by email with
 * explicit per-section permissions (or updates an existing appointed admin's permissions).
 */
export async function appointAdminByEmail(
  email: string,
  permissions?: AdminPermissions,
  reason = "",
): Promise<User> {
  assertCommercialWriteAllowed({ adminOnly: true });
  if (!isCurrentUserPrimaryAdmin(getState(), authSession)) {
    throw new Error(
      "Лише головний адміністратор має право призначати адміністраторів за email.",
    );
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Вкажіть коректну email-адресу зареєстрованого користувача.");
  }
  if (isPrimaryAdminEmail(cleanEmail)) {
    throw new Error("Неможливо змінювати права головного адміністратора.");
  }

  const normalizedPerms = normalizeAdminPermissions(permissions ?? null, false);
  const cleanReason = reason.trim();
  const s = getState();
  const existing = s.users.find((u) => u.email.trim().toLowerCase() === cleanEmail);

  if (existing) {
    if (existing.role === "admin") {
      await updateAdminPermissions(existing.id, normalizedPerms, cleanReason);
      return (
        getState().users.find((u) => u.id === existing.id) ?? {
          ...existing,
          adminPermissions: normalizedPerms,
        }
      );
    }
    await setUserAdminRole(existing.id, true, cleanReason, normalizedPerms);
    return (
      getState().users.find((u) => u.id === existing.id) ?? {
        ...existing,
        role: "admin",
        canHost: true,
        adminPermissions: normalizedPerms,
      }
    );
  }

  if (canWriteSupabase()) {
    const remote = await requestAdminManageAction({
      email: cleanEmail,
      action: "grant",
      permissions: normalizedPerms,
      ...(cleanReason ? { reason: cleanReason } : {}),
    });
    if (remote.persistedByServer) {
      await refreshFromSupabase();
      const loaded = getState().users.find(
        (u) =>
          u.email.trim().toLowerCase() === cleanEmail ||
          (remote.userId && u.id === remote.userId),
      );
      if (loaded) return loaded;
    }
  }

  throw new Error(
    `Користувача з email ${cleanEmail} не знайдено. Користувач має спочатку зареєструватися на ROVVELA.`,
  );
}

/**
 * Primary Administrator only: updates granular permissions for an appointed administrator at any time.
 */
export async function updateAdminPermissions(
  userId: string,
  permissions: AdminPermissions,
  reason = "",
): Promise<void> {
  assertCommercialWriteAllowed({ adminOnly: true });
  if (!isCurrentUserPrimaryAdmin(getState(), authSession)) {
    throw new Error(
      "Лише головний адміністратор має право змінювати права доступу інших адміністраторів.",
    );
  }

  const normalizedPerms = normalizeAdminPermissions(permissions, false);
  const cleanReason = reason.trim();
  let prevUser: User | undefined;
  let nextActivity: User["activity"] | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const target = s.users.find((u) => u.id === userId || u.uid === userId);
    if (!target) {
      throw new Error("Адміністратора не знайдено.");
    }
    const me = currentUser(s);
    const actorId = authSession.uid ?? me?.id;
    const perm = canActorManageTargetAdmin(true, actorId, target);
    if (!perm.allowed) {
      throw new Error(perm.reason ?? "Неможливо змінювати права цього облікового запису.");
    }
    if (target.role !== "admin") {
      throw new Error("Цей користувач не має ролі адміністратора.");
    }

    prevUser = target;
    const enabledLabels = ADMIN_PERMISSION_META.filter((m) => normalizedPerms[m.key]).map(
      (m) => m.shortLabel,
    );
    const summary = enabledLabels.length > 0 ? enabledLabels.join(", ") : "усі розділи закрито";
    const note = `Оновлено права адміністратора (${summary})${cleanReason ? `: ${cleanReason}` : ""}`;
    nextActivity = [{ at: now(), text: note }, ...target.activity];

    const nextState: AppState = {
      ...s,
      users: s.users.map((u) =>
        u.id === target.id
          ? {
              ...u,
              adminPermissions: normalizedPerms,
              activity: nextActivity ?? u.activity,
            }
          : u,
      ),
    };
    auditEntry = makeAuditEntry(
      nextState,
      "Оновлено права доступу адміністратора",
      `${target.name} (${target.email}) — ${summary}`,
    );
    return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (prevUser && canWriteSupabase()) {
    const snapshot = prevUser;
    try {
      const remote = await requestAdminManageAction({
        userId: snapshot.id,
        action: "update_permissions",
        permissions: normalizedPerms,
        ...(cleanReason ? { reason: cleanReason } : {}),
      });
      if (!remote.persistedByServer) {
        await persistUserFields(snapshot.id, {
          adminPermissions: normalizedPerms,
          ...(nextActivity ? { activity: nextActivity } : {}),
        });
        if (auditEntry && authSession.uid) {
          void persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
        }
      }
    } catch (err) {
      setState((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === snapshot.id ? snapshot : u)),
      }));
      reportAsyncError(err, "Не вдалося оновити права доступу адміністратора");
      await refreshFromSupabase();
      throw err;
    }
  }
}

/**
 * Safely deletes a user account as admin.
 * - Never allows deleting the Primary Admin or the current active account.
 * - Only the Primary Admin may delete an appointed administrator.
 * - Strictly blocks deleting users with real listings, bookings, or commission history.
 */
export const adminDeleteUser = (userId: string, reason = ""): Promise<void> => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let prevUser: User | undefined;
  let removed = false;
  let targetWasAdmin = false;
  let auditEntry: AuditEntry | undefined;
  const cleanReason = reason.trim();

  setState((s) => {
    const target = s.users.find((u) => u.id === userId || u.uid === userId);
    if (!target) {
      throw new Error("Користувача не знайдено");
    }
    const me = currentUser(s);
    const actorIsPrimary = isCurrentUserPrimaryAdmin(s, authSession);
    const actorId = authSession.uid ?? me?.id;
    const perm = canActorManageTargetAdmin(actorIsPrimary, actorId, target);
    if (!perm.allowed) {
      throw new Error(
        perm.reason ??
          "Неможливо видалити обліковий запис адміністратора або поточний активний акаунт.",
      );
    }

    const uidMatch = target.uid ?? target.id;
    const realListingsCount = s.listings.filter(
      (l) =>
        !l.isDemo &&
        !l.isTest &&
        !isListingDeleted(l) &&
        (l.hostId === target.id || l.hostUid === uidMatch),
    ).length;
    if (realListingsCount > 0) {
      throw new Error(
        `Неможливо видалити акаунт: у користувача є реальні об'єкти (${realListingsCount} шт.). Спочатку видаліть об'єкти або заблокуйте користувача.`,
      );
    }

    const realBookingsCount = s.bookings.filter(
      (b) =>
        !b.isTest &&
        (b.travelerId === target.id ||
          b.travelerUid === uidMatch ||
          b.hostId === target.id ||
          b.hostUid === uidMatch),
    ).length;
    if (realBookingsCount > 0) {
      throw new Error(
        `Неможливо видалити акаунт: у користувача є пов'язані реальні бронювання (${realBookingsCount} шт.). Для обмеження доступу використайте «Блокувати».`,
      );
    }

    const realCommissionsCount = (s.commissionEntries ?? []).filter(
      (c) => !c.isTest && (c.hostId === target.id || c.hostUid === uidMatch),
    ).length;
    if (realCommissionsCount > 0) {
      throw new Error(
        `Неможливо видалити акаунт: є пов'язані комісійні нарахування (${realCommissionsCount} шт.). Використайте «Блокувати».`,
      );
    }

    prevUser = target;
    targetWasAdmin = target.role === "admin";
    removed = true;
    const next: AppState = {
      ...s,
      users: s.users.filter((u) => u.id !== target.id),
      notifications: s.notifications.filter(
        (n) => n.userId !== target.id && n.userUid !== uidMatch,
      ),
    };
    auditEntry = makeAuditEntry(
      next,
      targetWasAdmin ? "Видалено адміністратора" : "Видалено обліковий запис користувача",
      `${target.name} (${target.email})${cleanReason ? ` — ${cleanReason}` : ""}`,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (removed && prevUser && canWriteSupabase()) {
    const deletedSnapshot = prevUser;
    const persistDeletion = async () => {
      if (targetWasAdmin) {
        const remote = await requestAdminManageAction({
          userId: deletedSnapshot.id,
          action: "delete",
          ...(cleanReason ? { reason: cleanReason } : {}),
        });
        if (remote.persistedByServer) return;
      }
      await persistAdminDeleteUser(
        deletedSnapshot.id,
        auditEntry,
        authSession.uid ?? undefined,
      );
    };

    return persistDeletion().catch(async (err) => {
      setState((s) => ({
        ...s,
        users: s.users.some((u) => u.id === deletedSnapshot.id)
          ? s.users
          : [deletedSnapshot, ...s.users],
      }));
      reportAsyncError(err, "Не вдалося видалити користувача");
      await refreshFromSupabase();
      throw err;
    });
  }
  return Promise.resolve();
};

export const setUserStatus = (id: string, status: User["status"], reason: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let prevUser: User | undefined;
  let targetIsAdmin = false;
  let activity: User["activity"] | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const u = s.users.find((x) => x.id === id);
    if (!u) return s;
    const me = currentUser(s);
    const actorIsPrimary = isCurrentUserPrimaryAdmin(s, authSession);
    const actorId = authSession.uid ?? me?.id;
    const perm = canActorManageTargetAdmin(actorIsPrimary, actorId, u);
    if (!perm.allowed) {
      throw new Error(perm.reason ?? "Недостатньо прав для зміни статусу цього користувача.");
    }

    prevUser = u;
    targetIsAdmin = u.role === "admin";
    const text = status === "blocked" ? `Доступ заблоковано: ${reason}` : "Доступ відновлено";
    activity = [{ at: now(), text }, ...u.activity];
    const next = {
      ...s,
      users: s.users.map((x) =>
        x.id === id ? { ...x, status, activity: activity ?? x.activity } : x,
      ),
    };
    auditEntry = makeAuditEntry(
      next,
      status === "blocked" ? "Заблоковано користувача" : "Відновлено доступ користувача",
      u.name,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && activity && prevUser) {
    const snapshot = prevUser;
    const activitySnapshot = activity;
    const persistStatus = async () => {
      if (targetIsAdmin) {
        const remote = await requestAdminManageAction({
          userId: id,
          action: status === "blocked" ? "block" : "unblock",
          reason,
        });
        if (remote.persistedByServer) return;
      }
      await persistUserFields(id, { status, activity: activitySnapshot });
      if (auditEntry && authSession.uid) {
        void persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
      }
    };
    void persistStatus().catch((err) => {
      setState((s) => ({
        ...s,
        users: s.users.map((x) => (x.id === snapshot.id ? snapshot : x)),
      }));
      reportAsyncError(err, "Не вдалося змінити статус користувача");
    });
  }
};

export const setUserTester = (id: string, isTester: boolean) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const u = s.users.find((x) => x.id === id);
    if (!u) return s;
    const text = isTester
      ? "Надано доступ до TEST MODE"
      : "Вимкнено доступ до TEST MODE";
    const activity = [{ at: now(), text }, ...u.activity];
    const next = {
      ...s,
      users: s.users.map((x) => (x.id === id ? { ...x, isTester, activity } : x)),
    };
    auditEntry = makeAuditEntry(next, text, u.name);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase()) {
    void persistUserFields(id, { isTester }).catch((err) =>
      reportAsyncError(err, "Не вдалося оновити права тестувальника"),
    );
    if (auditEntry && authSession.uid) {
      void persistAuditOnly(auditEntry, authSession.uid).catch(() => {});
    }
  }
};

export const applyLocalTestDataCleanup = () => {
  setState((s) => {
    const testBookingIds = new Set(s.bookings.filter((b) => b.isTest).map((b) => b.id));
    const next: AppState = {
      ...s,
      listings: s.listings.filter((l) => !l.isTest),
      bookings: s.bookings.filter((b) => !b.isTest),
      payments: s.payments.filter((p) => !p.isTest && !testBookingIds.has(p.bookingId)),
      notifications: s.notifications.filter((n) => !n.isTest),
    };
    return audit(next, "Очищено тестові дані (TEST MODE)", "test_data", "success");
  });
};

export const moderateReview = (
  id: string,
  action: "hide" | "restore" | "dismiss",
  reason: string,
) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let auditEntry: AuditEntry | undefined;
  let patch: Partial<{ status: Review["status"]; complaint: string; hiddenReason: string }> | undefined;

  setState((s) => {
    const next = {
      ...s,
      reviews: s.reviews.map((r) => {
        if (r.id !== id) return r;
        if (action === "hide") {
          patch = { status: "hidden", hiddenReason: reason };
          return { ...r, status: "hidden" as const, hiddenReason: reason };
        }
        patch = {
          status: "published",
          hiddenReason: "",
          ...(action === "dismiss" ? { complaint: "" } : {}),
        };
        return {
          ...r,
          status: "published" as const,
          hiddenReason: "",
          complaint: action === "dismiss" ? "" : r.complaint,
        };
      }),
    };
    const label =
      action === "hide"
        ? "Приховано відгук"
        : action === "restore"
          ? "Відновлено відгук"
          : "Скаргу на відгук відхилено";
    auditEntry = makeAuditEntry(next, label, id);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && patch) {
    void persistReviewPatch(id, patch, auditEntry, authSession.uid ?? undefined).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити відгук");
      void refreshFromSupabase();
    });
  }
};

export const replyTicket = (id: string, text: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let nextPatch: Partial<{ status: Ticket["status"]; messages: Ticket["messages"]; updatedAt: string }> | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const next = {
      ...s,
      tickets: s.tickets.map((t) => {
        if (t.id !== id) return t;
        const status = (t.status === "open" ? "in_progress" : t.status) as TicketStatus;
        const updatedAt = now();
        const messages = [...t.messages, { from: "support" as const, text, at: updatedAt }];
        nextPatch = { status, updatedAt, messages };
        return { ...t, status, updatedAt, messages };
      }),
    };
    auditEntry = makeAuditEntry(next, "Відповідь на звернення", id);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && nextPatch) {
    void persistTicketPatch(id, nextPatch, auditEntry, authSession.uid ?? undefined).catch(
      (err) => {
        reportAsyncError(err, "Не вдалося відповісти на звернення");
        void refreshFromSupabase();
      },
    );
  }
};

export const setTicketStatus = (id: string, status: TicketStatus) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "usersListings" });
  let updatedAt = now();
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    updatedAt = now();
    const next = {
      ...s,
      tickets: s.tickets.map((t) => (t.id === id ? { ...t, status, updatedAt } : t)),
    };
    auditEntry = makeAuditEntry(
      next,
      `Статус звернення: ${status === "resolved" ? "вирішено" : status === "open" ? "відкрито" : "в роботі"}`,
      id,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase()) {
    void persistTicketPatch(
      id,
      { status, updatedAt },
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося змінити статус звернення");
      void refreshFromSupabase();
    });
  }
};

export const refundBooking = (bookingId: string, reason = "") => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  let targetBooking: Booking | undefined;
  let travelerName = "";
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b || s.payments.some((p) => p.bookingId === bookingId && p.type === "refund")) return s;
    targetBooking = b;
    travelerName =
      s.users.find((u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid))
        ?.name ?? "Гість";
    const next: AppState = {
      ...s,
      bookings: s.bookings.map((x) =>
        x.id === bookingId ? { ...x, status: "cancelled" as const } : x,
      ),
      payments: [
        {
          id: `R-${bookingId}`,
          bookingId,
          type: "refund" as const,
          amount: b.total,
          status: "pending" as const,
          at: now(),
          party: travelerName,
        },
        ...s.payments.filter(
          (p) => !(p.bookingId === bookingId && (p.type === "payout" || p.type === "commission")),
        ),
      ],
    };
    auditEntry = makeAuditEntry(
      next,
      "Оформлено повернення (демо)",
      `${bookingId}${reason ? " — " + reason : ""}`,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && targetBooking) {
    const refundedBooking = targetBooking;
    void persistBookingRefundUpdate({
      booking: refundedBooking,
      nextBookingStatus: "cancelled",
      nextPaymentStatus: "refunded",
      cumulativeRefunded: refundedBooking.total,
      refundRef: `R-${refundedBooking.id}`,
      refundReason: reason || "Оформлено повернення адміністратором",
      ...(auditEntry ? { auditEntry } : {}),
      ...(authSession.uid ? { actorUid: authSession.uid } : {}),
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося оформити повернення");
      void refreshFromSupabase();
    });
  }
};

export const setPaymentStatus = (id: string, status: "success" | "failed") => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  let auditEntry: AuditEntry | undefined;
  setState((s) => {
    const next = { ...s, payments: s.payments.map((p) => (p.id === id ? { ...p, status } : p)) };
    auditEntry = makeAuditEntry(
      next,
      status === "success"
        ? "Операцію позначено виконаною (демо)"
        : "Операцію позначено невдалою (демо)",
      id,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });
  if (canWriteSupabase()) {
    void persistPaymentStatus(id, status, auditEntry, authSession.uid ?? undefined).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити статус платежу");
      void refreshFromSupabase();
    });
  }
};

export const toggleCategory = (id: CategoryId, label: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "siteSettings" });
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const off = s.disabledCategories.includes(id);
    const nextDisabled = off
      ? s.disabledCategories.filter((c) => c !== id)
      : [...s.disabledCategories, id];
    const next = { ...s, disabledCategories: nextDisabled };
    snapshot = next;
    auditEntry = makeAuditEntry(next, off ? "Увімкнено категорію" : "Вимкнено категорію", label);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити категорії");
      void refreshFromSupabase();
    });
  }
};

export const toggleRegion = (id: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "siteSettings" });
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const r = s.regions.find((x) => x.id === id);
    if (!r) return s;
    const updatedRegion = { ...r, enabled: !r.enabled };
    const next = { ...s, regions: s.regions.map((x) => (x.id === id ? updatedRegion : x)) };
    snapshot = next;
    auditEntry = makeAuditEntry(next, r.enabled ? "Вимкнено область" : "Увімкнено область", r.name);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити область");
      void refreshFromSupabase();
    });
  }
};

export const addRegion = (name: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "siteSettings" });
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const newRegion = { id: uid("rg"), name, enabled: true, cities: [] };
    const next = { ...s, regions: [...s.regions, newRegion] };
    snapshot = next;
    auditEntry = makeAuditEntry(next, "Додано область", name);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося додати область");
      void refreshFromSupabase();
    });
  }
};

export const addCity = (regionId: string, city: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "siteSettings" });
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const nextRegions = s.regions.map((r) => {
      if (r.id !== regionId || r.cities.includes(city)) return r;
      return { ...r, cities: [...r.cities, city] };
    });
    const next = { ...s, regions: nextRegions };
    snapshot = next;
    auditEntry = makeAuditEntry(next, "Додано населений пункт", city);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося додати місто");
      void refreshFromSupabase();
    });
  }
};

export const removeCity = (regionId: string, city: string) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "siteSettings" });
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const nextRegions = s.regions.map((r) => {
      if (r.id !== regionId) return r;
      return { ...r, cities: r.cities.filter((c) => c !== city) };
    });
    const next = { ...s, regions: nextRegions };
    snapshot = next;
    auditEntry = makeAuditEntry(next, "Видалено населений пункт", city);
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося видалити місто");
      void refreshFromSupabase();
    });
  }
};

export const updateSettings = (patch: Partial<Settings>, reason = "") => {
  assertCommercialWriteAllowed({ adminOnly: true });
  const requiredPerms = getRequiredPermissionsForSettingsPatch(
    patch as Record<string, unknown>,
  );
  for (const perm of requiredPerms) {
    if (!currentAdminHasPermission(perm)) {
      const label = ADMIN_PERMISSION_META.find((m) => m.key === perm)?.label ?? perm;
      throw new Error(`Недостатньо прав адміністратора: потрібен доступ до «${label}».`);
    }
  }
  if (patch.commissionPct !== undefined) {
    const pct = Number(patch.commissionPct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 50) {
      throw new Error("Глобальна ставка комісії повинна бути в межах від 0% до 50%");
    }
    patch = { ...patch, commissionPct: Math.round(pct * 100) / 100 };
  }
  if (patch.commissionDueDays !== undefined) {
    const due = Math.round(Number(patch.commissionDueDays));
    if (!Number.isFinite(due) || due < 1 || due > 60) {
      throw new Error("Термін сплати комісії повинен бути від 1 до 60 днів");
    }
    patch = { ...patch, commissionDueDays: due };
  }
  if (patch.overdueRestrictionDays !== undefined) {
    const over = Math.round(Number(patch.overdueRestrictionDays));
    if (!Number.isFinite(over) || over < 1 || over > 90) {
      throw new Error("Термін обмеження нових бронювань повинен бути від 1 до 90 днів");
    }
    patch = { ...patch, overdueRestrictionDays: over };
  }
  if (patch.operatorBankCard !== undefined) {
    const cleanDigits = patch.operatorBankCard.replace(/[\s-]+/g, "");
    if (cleanDigits && !/^\d{16}$/.test(cleanDigits)) {
      throw new Error("Номер картки отримувача повинен містити рівно 16 цифр.");
    }
    patch = {
      ...patch,
      operatorBankCard: cleanDigits ? cleanDigits.replace(/(\d{4})(?=\d)/g, "$1 ") : "",
    };
  }
  if (patch.operatorCardHolder !== undefined) {
    patch = { ...patch, operatorCardHolder: patch.operatorCardHolder.trim() };
  }
  if (patch.operatorPaymentChannels !== undefined) {
    const validChannels = patch.operatorPaymentChannels.filter(
      (ch): ch is CommissionPaymentMethod =>
        ch === "bank_transfer" || ch === "card_transfer" || ch === "hosted_link",
    );
    patch = {
      ...patch,
      operatorPaymentChannels: validChannels.length > 0 ? validChannels : ["bank_transfer"],
    };
  }
  if (patch.operatorActivePaymentMethod !== undefined) {
    const allowed =
      patch.operatorActivePaymentMethod === "bank_transfer" ||
      patch.operatorActivePaymentMethod === "card_transfer" ||
      patch.operatorActivePaymentMethod === "both"
        ? patch.operatorActivePaymentMethod
        : "both";
    patch = { ...patch, operatorActivePaymentMethod: allowed };
  }
  if (patch.operatorPaymentNote !== undefined) {
    patch = { ...patch, operatorPaymentNote: patch.operatorPaymentNote.trim().slice(0, 600) };
  }
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;
  const rateChanges: CommissionRateChange[] = [];

  setState((s) => {
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const sanitizedPatch: Partial<Settings> = {
      ...patch,
      livePaymentsEnabled: false,
    };
    const nextSettings: Settings = { ...s.settings, ...sanitizedPatch };

    if (
      typeof sanitizedPatch.commissionPct === "number" &&
      sanitizedPatch.commissionPct !== s.settings.commissionPct
    ) {
      rateChanges.push({
        id: uid("crh"),
        scope: "global",
        targetLabel: "Глобальна ставка платформи",
        oldPct: s.settings.commissionPct,
        newPct: sanitizedPatch.commissionPct,
        reason: reason.trim() || "Оновлено глобальну ставку комісії (для майбутніх бронювань)",
        changedBy: actor,
        ...(authSession.uid ? { changedByUid: authSession.uid } : {}),
        changedAt: ts,
      });
    }

    if (sanitizedPatch.categoryCommissions) {
      const prevMap = s.settings.categoryCommissions ?? {};
      const nextMap = sanitizedPatch.categoryCommissions;
      const allCats = new Set([...Object.keys(prevMap), ...Object.keys(nextMap)]) as Set<CategoryId>;
      for (const cat of allCats) {
        const oldVal = typeof prevMap[cat] === "number" ? prevMap[cat]! : null;
        const newVal = typeof nextMap[cat] === "number" ? nextMap[cat]! : null;
        if (oldVal !== newVal) {
          rateChanges.push({
            id: uid("crh"),
            scope: "category",
            targetId: cat,
            targetLabel: `Категорія: ${cat}`,
            oldPct: oldVal,
            newPct: newVal,
            reason: reason.trim() || "Оновлено ставку комісії категорії (для майбутніх бронювань)",
            changedBy: actor,
            ...(authSession.uid ? { changedByUid: authSession.uid } : {}),
            changedAt: ts,
          });
        }
      }
    }

    const next: AppState = {
      ...s,
      settings: nextSettings,
      commissionRateHistory: [...rateChanges, ...(s.commissionRateHistory ?? [])],
    };
    snapshot = next;
    auditEntry = makeAuditEntry(
      next,
      "Змінено налаштування платформи",
      Object.keys(sanitizedPatch).join(", "),
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти налаштування");
      void refreshFromSupabase();
    });
    for (const rc of rateChanges) {
      void persistCommissionRateChange(rc).catch(() => {});
    }
  }
};

export const updateListingCommissionOverride = (
  listingId: string,
  commissionOverridePct: number | null,
  reason = "",
) => {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  if (
    commissionOverridePct !== null &&
    (!Number.isFinite(commissionOverridePct) ||
      commissionOverridePct < 0 ||
      commissionOverridePct > 50)
  ) {
    throw new Error("Індивідуальна комісія об'єкта повинна бути від 0% до 50%");
  }
  const normalized =
    commissionOverridePct === null ? null : Math.round(commissionOverridePct * 100) / 100;
  let updated: Listing | undefined;
  let auditEntry: AuditEntry | undefined;
  let rateChange: CommissionRateChange | undefined;

  setState((s) => {
    const l = s.listings.find((x) => x.id === listingId);
    if (!l) return s;
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const oldVal =
      typeof l.commissionOverridePct === "number" ? l.commissionOverridePct : null;
    if (oldVal !== normalized) {
      rateChange = {
        id: uid("crh"),
        scope: "listing",
        targetId: listingId,
        targetLabel: `Об'єкт: ${l.title}`,
        oldPct: oldVal,
        newPct: normalized,
        reason:
          reason.trim() ||
          (normalized === null
            ? "Скинуто індивідуальну комісію об'єкта"
            : `Встановлено індивідуальну комісію ${normalized}% (лише майбутні бронювання)`),
        changedBy: actor,
        ...(authSession.uid ? { changedByUid: authSession.uid } : {}),
        changedAt: ts,
      };
    }
    let next = patchListing(s, listingId, (x) => {
      updated = {
        ...x,
        commissionOverridePct: normalized,
        updatedAt: ts,
        history: [
          ...x.history,
          {
            at: ts,
            actor,
            action:
              normalized === null
                ? "Скинуто індивідуальну комісію об'єкта"
                : `Встановлено індивідуальну комісію ${normalized}%`,
            note: reason.trim(),
          },
        ],
      };
      return updated;
    });
    if (rateChange) {
      next = {
        ...next,
        commissionRateHistory: [rateChange, ...(next.commissionRateHistory ?? [])],
      };
    }
    auditEntry = makeAuditEntry(
      next,
      normalized === null
        ? "Скинуто індивідуальну комісію"
        : `Індивідуальна комісія ${normalized}%`,
      l.title,
    );
    return audit(next, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && updated) {
    void persistListing(updated, false, undefined, auditEntry, authSession.uid ?? undefined).catch(
      (err) => {
        reportAsyncError(err, "Не вдалося зберегти комісію об'єкта");
        void refreshFromSupabase();
      },
    );
    if (rateChange) {
      void persistCommissionRateChange(rateChange).catch(() => {});
    }
  }
};

export const saveHostPayoutSettings = (settings: HostPayoutSettings) => {
  assertVerifiedSession();
  const validationError = validatePayoutRequisites({
    method: settings.method,
    destination: settings.destination,
    recipientName: settings.recipientName,
    ...(settings.okpo ? { okpo: settings.okpo } : {}),
  });
  if (validationError) {
    throw new Error(validationError);
  }
  const normalized: HostPayoutSettings = {
    method: settings.method,
    destination: settings.destination.replace(/\s+/g, "").toUpperCase(),
    ...(settings.okpo?.trim() ? { okpo: settings.okpo.trim() } : {}),
    recipientName: settings.recipientName.trim(),
    payoutSchedule: settings.payoutSchedule ?? "manual",
    updatedAt: now(),
  };

  let targetUid = "";
  setState((s) => {
    const me = currentUser(s);
    if (!me) throw new Error("Увійдіть у кабінет власника");
    targetUid = me.uid ?? me.id;
    return {
      ...s,
      users: s.users.map((u) =>
        u.id === me.id ? { ...u, payoutSettings: normalized, lastActive: now() } : u,
      ),
    };
  });

  if (targetUid && canWriteSupabase(false)) {
    void persistUserFields(targetUid, {
      payoutSettings: normalized,
      lastActive: now(),
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти реквізити для виплат");
      void refreshFromSupabase();
    });
  }
};

// ---------- Stage 2.2: Server-Verified Online Payments & Policy Refunds ----------
export function attachBookingPaymentOrder(
  bookingId: string,
  orderId: string,
  provider: string,
  mode: "test" | "live",
  serverState?: {
    status: "pending" | "paid" | "failed" | "partial_refund" | "refunded" | "cancelled";
    webhookVerified: boolean;
    transactionRef?: string;
  },
) {
  setState((s) => ({
    ...s,
    bookings: s.bookings.map((b) => {
      if (b.id !== bookingId) return b;
      const nextPayStatus =
        b.paymentStatus === "refunded"
          ? "refunded"
          : b.paymentStatus === "partial_refund" || serverState?.status === "partial_refund"
            ? "partial_refund"
            : b.paymentStatus === "paid" || serverState?.status === "paid"
              ? "paid"
              : serverState?.status === "refunded"
                ? "refunded"
                : serverState?.status === "failed"
                  ? "failed"
                  : "pending";
      return {
        ...b,
        paymentStatus: nextPayStatus,
        paymentOrderId: orderId,
        paymentProvider: provider,
        paymentMode: mode,
      };
    }),
  }));
}

export function recordBookingPaymentConfirmed(
  bookingId: string,
  orderId: string,
  provider: string,
  mode: "test" | "live",
  transactionRef: string,
) {
  assertCommercialWriteAllowed();
  let targetBooking: Booking | undefined;
  let travelerName = "";
  let alreadyConfirmedPaid = false;

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) return s;

    // Idempotency: ignore duplicate webhook confirmations if already paid & confirmed.
    if (b.paymentStatus === "paid" && b.status === "confirmed") {
      alreadyConfirmedPaid = true;
      return s;
    }

    // Verify availability before auto-confirming so concurrent bookings cannot double-book.
    if (b.status !== "confirmed" && b.status !== "completed") {
      const listing = s.listings.find((l) => l.id === b.listingId);
      if (listing) {
        const merged = getLockedBookingsForAvailability(
          b.listingId,
          s.bookings.filter((x) => x.id !== bookingId),
        );
        const issue = bookingIssue(listing, merged, b.from, b.to, b.guests);
        if (issue) throw new Error(issue);
      }
    }

    const nextStatus: BookingStatus =
      b.status === "completed" ? "completed" : "confirmed";

    targetBooking = {
      ...b,
      status: nextStatus,
      paymentStatus: "paid",
      paymentOrderId: orderId,
      paymentProvider: provider,
      paymentMode: mode,
    };
    travelerName =
      s.users.find((u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid))
        ?.name ?? "Гість";
    const ts = now();
    const hasPay = s.payments.some((p) => p.bookingId === bookingId && p.type === "payment");
    const nextPayments = hasPay
      ? s.payments.map((p) =>
          p.bookingId === bookingId && p.type === "payment"
            ? { ...p, status: "success" as const, orderId, provider, mode, transferRef: transactionRef }
            : p,
        )
      : [
          {
            id: `P-${bookingId}`,
            bookingId,
            type: "payment" as const,
            amount: b.total,
            status: "success" as const,
            at: ts,
            party: travelerName,
            travelerUid: b.travelerUid ?? b.travelerId,
            hostUid: b.hostUid ?? b.hostId,
            orderId,
            provider,
            mode,
            transferRef: transactionRef,
            currency: b.currency ?? "UAH",
            ...(b.isTest ? { isTest: true } : {}),
          },
          {
            id: `C-${bookingId}`,
            bookingId,
            type: "commission" as const,
            amount: b.commission,
            status: "success" as const,
            at: ts,
            party: "ROVVELA",
            travelerUid: b.travelerUid ?? b.travelerId,
            hostUid: b.hostUid ?? b.hostId,
            orderId,
            provider,
            mode,
            currency: b.currency ?? "UAH",
            ...(b.isTest ? { isTest: true } : {}),
          },
          {
            id: `O-${bookingId}`,
            bookingId,
            type: "payout" as const,
            amount: Math.max(0, b.total - b.commission),
            status: "pending" as const,
            at: ts,
            party: b.hostId,
            travelerUid: b.travelerUid ?? b.travelerId,
            hostUid: b.hostUid ?? b.hostId,
            orderId,
            provider,
            mode,
            currency: b.currency ?? "UAH",
            ...(b.isTest ? { isTest: true } : {}),
          },
          ...s.payments,
        ];

    const notice = createNoticeRecord(
      b.hostId,
      b.hostUid ?? b.hostId,
      b.isTest
        ? `[TEST] Тестову оплату ${b.total} ${b.currency ?? "UAH"} за ${bookingId} підтверджено в Sandbox (без реального списання).`
        : `Оплату ${b.total} ${b.currency ?? "UAH"} за бронювання ${bookingId} підтверджено (${mode === "test" ? "Тестовий шлюз" : provider.toUpperCase()}). Бронювання автоматично підтверджено, дати заблоковано.`,
      bookingId,
    );

    return notify(
      {
        ...s,
        bookings: s.bookings.map((x) => (x.id === bookingId ? targetBooking! : x)),
        payments: nextPayments,
      },
      b.hostId,
      notice.text,
      notice,
    );
  });

  if (alreadyConfirmedPaid || !targetBooking) return;

  // Immediately sync in-memory bookingLocks ONLY for LIVE bookings (test bookings never block real dates).
  const bLocked = targetBooking;
  if (!bLocked.isTest) {
    const existingLockIds = new Set(bookingLocks.map((lk) => lk.id));
    const newLocks: BookingLock[] = [];
    for (let i = 0; i < bLocked.nights; i += 1) {
      const date = addDays(bLocked.from, i);
      const lockId = `${bLocked.listingId}_${date}`;
      if (!existingLockIds.has(lockId)) {
        newLocks.push({
          id: lockId,
          listingId: bLocked.listingId,
          bookingId: bLocked.id,
          date,
          hostUid: bLocked.hostUid ?? bLocked.hostId,
        });
      }
    }
    if (newLocks.length) {
      bookingLocks = [...bookingLocks, ...newLocks];
      emitLocks();
    }
  }

  if (canWriteSupabase()) {
    void persistBookingPaymentConfirmed(
      bLocked,
      orderId,
      provider,
      mode,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти підтвердження оплати у Supabase");
      void refreshFromSupabase();
    });
  }

  const sNow = getState();
  const traveler = sNow.users.find((u) => u.id === bLocked.travelerId || u.uid === bLocked.travelerUid);
  const host = sNow.users.find((u) => u.id === bLocked.hostId || u.uid === bLocked.hostUid);
  void emitCommercialNotification({
    userId: bLocked.travelerId,
    userUid: bLocked.travelerUid ?? bLocked.travelerId,
    role: "traveler",
    event: "payment_confirmed",
    title: `Оплату за бронювання ${bLocked.id} підтверджено`,
    body: `Оплату ${bLocked.total} ${bLocked.currency ?? "UAH"} перевірено сервером (${mode === "test" ? "Тестовий режим" : provider}). Бронювання автоматично підтверджено! Код: ${transactionRef}.`,
    emailTo: traveler?.email,
    link: "/account/bookings",
  });
  void emitCommercialNotification({
    userId: bLocked.hostId,
    userUid: bLocked.hostUid ?? bLocked.hostId,
    role: "host",
    event: "payment_confirmed",
    title: `Отримано оплату та підтверджено ${bLocked.id}`,
    body: `Гість оплатив ${bLocked.total} ${bLocked.currency ?? "UAH"}. Бронювання підтверджено автоматично, дати заблоковано в календарі.`,
    emailTo: host?.email,
    link: "/host/bookings",
  });
}

export function recordBookingPaymentFailed(bookingId: string, orderId: string) {
  let failedBooking: Booking | undefined;
  setState((s) => ({
    ...s,
    bookings: s.bookings.map((b) => {
      if (b.id !== bookingId) return b;
      if (
        b.paymentStatus === "paid" ||
        b.paymentStatus === "refunded" ||
        b.paymentStatus === "partial_refund"
      ) {
        failedBooking = b;
        return b;
      }
      failedBooking = { ...b, paymentStatus: "failed", paymentOrderId: orderId };
      return failedBooking;
    }),
  }));
  if (canWriteSupabase() && failedBooking && failedBooking.paymentStatus === "failed") {
    void persistBookingPaymentFailed(failedBooking, orderId).catch(() => {});
  }
}

export async function cancelBookingWithPolicyRefund(
  bookingId: string,
  initiator: "traveler" | "host" | "admin",
  reason = "",
  opts?: { requestedRefundAmount?: number; refundIdempotencyKey?: string },
): Promise<{ refundAmount: number; refundPercent: number; reason: string; refundRef: string }> {
  assertCommercialWriteAllowed();
  const s = getState();
  const b = s.bookings.find((x) => x.id === bookingId);
  if (!b) throw new Error("Бронювання не знайдено");
  const listing = s.listings.find((l) => l.id === b.listingId);
  const cancellation = listing?.cancellation ?? "moderate";
  const wasPaid =
    b.paymentStatus === "paid" ||
    b.paymentStatus === "partial_refund" ||
    s.payments.some((p) => p.bookingId === bookingId && p.type === "payment" && p.status === "success");

  const alreadyRefunded = Math.max(0, b.refundAmount ?? 0);
  const remainingRefundable = Math.max(0, b.total - alreadyRefunded);

  const localQuote = calcRefundQuote(b.total, cancellation, b.from, undefined, initiator);
  let refundDelta = wasPaid
    ? opts?.requestedRefundAmount !== undefined
      ? Math.round(opts.requestedRefundAmount)
      : Math.min(remainingRefundable, localQuote.refundAmount)
    : 0;
  if (wasPaid && opts?.requestedRefundAmount !== undefined) {
    if (!Number.isFinite(refundDelta) || refundDelta <= 0 || refundDelta > remainingRefundable) {
      throw new Error(
        `Сума повернення повинна бути від 1 до ${remainingRefundable} ${b.currency ?? "UAH"}`,
      );
    }
  }
  let refundPercent =
    wasPaid && b.total > 0 ? Math.round((refundDelta / b.total) * 100) : 0;
  let refundReason = wasPaid
    ? reason.trim() || localQuote.reason
    : "Бронювання скасовано до оплати.";
  let refundRef = wasPaid && refundDelta > 0 ? `RF-${bookingId}-${Date.now().toString(36)}` : "";
  let refundLedgerStatus: "success" | "pending" = "success";

  if (wasPaid && refundDelta > 0 && !isTestEnvironment()) {
    // Throws on provider error — never records fake refund if WebFP/WayForPay declines.
    const serverRefund = await requestServerRefund({
      bookingId,
      ...(b.paymentOrderId ? { orderId: b.paymentOrderId } : {}),
      total: b.total,
      cancellation,
      checkInDate: b.from,
      initiator,
      reason,
      ...(opts?.requestedRefundAmount !== undefined
        ? { requestedRefundAmount: refundDelta }
        : {}),
      ...(opts?.refundIdempotencyKey
        ? { refundIdempotencyKey: opts.refundIdempotencyKey }
        : {}),
    });
    if (serverRefund) {
      refundDelta = serverRefund.refundAmount;
      refundPercent = serverRefund.refundPercent;
      refundReason = serverRefund.reason;
      refundRef = serverRefund.refundRef;
      refundLedgerStatus = serverRefund.refundStatus === "refunded" ? "success" : "pending";
    }
  }

  const nextRefundTotal = Math.min(b.total, alreadyRefunded + refundDelta);
  const isFullRefund = wasPaid && nextRefundTotal >= b.total;
  const isPartialRefund = wasPaid && nextRefundTotal > 0 && nextRefundTotal < b.total;

  // Release dates immediately
  bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
  emitLocks();

  const travelerName =
    s.users.find((u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid))
      ?.name ?? "Гість";

  const refundPaymentId =
    alreadyRefunded === 0
      ? `R-${bookingId}`
      : `R-${bookingId}-${Date.now().toString(36)}`;

  let createdRefundPayment: Payment | undefined;
  let updatedBookingSnap: Booking | undefined;

  setState((prev) => {
    const current = prev.bookings.find((x) => x.id === bookingId);
    if (!current) return prev;

    const retainedGross = Math.max(0, current.total - nextRefundTotal);
    const commPct =
      typeof current.commissionPct === "number"
        ? current.commissionPct
        : current.total > 0
          ? Math.round((current.commission / current.total) * 100)
          : prev.settings.commissionPct;
    const retained = calcFinancialBreakdown(
      retainedGross,
      commPct,
      resolveProviderFeePct(prev.settings),
    );

    const nextPaymentStatus = isFullRefund
      ? ("refunded" as const)
      : isPartialRefund
        ? ("partial_refund" as const)
        : current.paymentStatus;

    updatedBookingSnap = {
      ...current,
      status: "cancelled",
      ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
      refundAmount: nextRefundTotal,
      ...(refundRef ? { refundRef } : {}),
      ...(refundReason ? { refundReason } : {}),
    };

    let nextPayments = prev.payments;
    if (wasPaid && refundDelta > 0) {
      createdRefundPayment = {
        id: refundPaymentId,
        bookingId,
        type: "refund",
        amount: refundDelta,
        status: refundLedgerStatus,
        at: now(),
        party: travelerName,
        travelerUid: current.travelerUid ?? current.travelerId,
        hostUid: current.hostUid ?? current.hostId,
        ...(current.paymentOrderId ? { orderId: current.paymentOrderId } : {}),
        ...(current.paymentProvider ? { provider: current.paymentProvider } : {}),
        ...(current.paymentMode ? { mode: current.paymentMode } : {}),
        ...(refundRef ? { transferRef: refundRef } : {}),
        currency: current.currency ?? "UAH",
      };

      if (isFullRefund) {
        nextPayments = [
          createdRefundPayment,
          ...prev.payments.filter(
            (p) =>
              !(p.bookingId === bookingId && (p.type === "payout" || p.type === "commission")),
          ),
        ];
      } else {
        // Partial refund: proportionally adjust retained commission and host payout
        nextPayments = [
          createdRefundPayment,
          ...prev.payments.map((p) => {
            if (p.bookingId !== bookingId) return p;
            if (p.type === "commission") return { ...p, amount: retained.commission };
            if (p.type === "payout") return { ...p, amount: retained.payout };
            return p;
          }),
        ];
      }
    }

    return {
      ...prev,
      bookings: prev.bookings.map((x) => (x.id === bookingId ? updatedBookingSnap! : x)),
      payments: nextPayments,
    };
  });

  if (canWriteSupabase()) {
    if (wasPaid && createdRefundPayment && updatedBookingSnap) {
      void persistBookingRefundUpdate({
        booking: updatedBookingSnap,
        nextBookingStatus: "cancelled",
        nextPaymentStatus: isFullRefund ? "refunded" : "partial_refund",
        cumulativeRefunded: nextRefundTotal,
        refundRef,
        refundReason,
      }).catch((err) => {
        reportAsyncError(err, "Не вдалося зберегти повернення у Supabase");
        void refreshFromSupabase();
      });
    } else {
      void persistBookingStatus(b, "cancelled", travelerName, undefined, authSession.uid ?? undefined)
        .catch((err) => {
          reportAsyncError(err, "Не вдалося скасувати бронювання");
          void refreshFromSupabase();
        });
    }
  }

  const traveler = s.users.find((u) => u.id === b.travelerId || u.uid === b.travelerUid);
  const host = s.users.find((u) => u.id === b.hostId || u.uid === b.hostUid);
  void emitCommercialNotification({
    userId: b.travelerId,
    userUid: b.travelerUid ?? b.travelerId,
    role: "traveler",
    event: "booking_cancelled",
    title: `Бронювання ${bookingId} скасовано`,
    body: wasPaid
      ? `${refundReason} Сума повернення: ${refundDelta} ${b.currency ?? "UAH"} (${refundPercent}%).`
      : "Бронювання скасовано.",
    emailTo: traveler?.email,
    link: "/account/bookings",
  });
  void emitCommercialNotification({
    userId: b.hostId,
    userUid: b.hostUid ?? b.hostId,
    role: "host",
    event: "booking_cancelled",
    title: `Скасовано бронювання ${bookingId}`,
    body: reason ? `Причина: ${reason}` : refundReason,
    emailTo: host?.email,
    link: "/host/bookings",
  });

  return { refundAmount: refundDelta, refundPercent, reason: refundReason, refundRef };
}

export async function adminIssueRefund(
  bookingId: string,
  amount: number,
  reason: string,
  opts?: { cancelBooking?: boolean; refundIdempotencyKey?: string },
): Promise<{
  refundAmount: number;
  refundTotal: number;
  isFullRefund: boolean;
  refundRef: string;
}> {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  const s = getState();
  const b = s.bookings.find((x) => x.id === bookingId);
  if (!b) throw new Error("Бронювання не знайдено");

  const wasPaid =
    b.paymentStatus === "paid" ||
    b.paymentStatus === "partial_refund" ||
    s.payments.some((p) => p.bookingId === bookingId && p.type === "payment" && p.status === "success");
  if (!wasPaid) {
    throw new Error("Неможливо оформити повернення для неоплаченого бронювання");
  }

  const alreadyRefunded = Math.max(0, b.refundAmount ?? 0);
  const remaining = Math.max(0, b.total - alreadyRefunded);
  if (remaining <= 0 || b.paymentStatus === "refunded") {
    throw new Error("Повне повернення за цим бронюванням вже виконано (захист від повторного повернення)");
  }

  const reqAmount = Math.round(Number(amount));
  if (!Number.isFinite(reqAmount) || reqAmount <= 0 || reqAmount > remaining) {
    throw new Error(
      `Сума повернення повинна бути від 1 до ${remaining} ${b.currency ?? "UAH"}`,
    );
  }

  const cleanReason = reason.trim() || "Повернення коштів адміністратором ROVVELA CONTROL";
  const listing = s.listings.find((l) => l.id === b.listingId);
  let confirmedAmount = reqAmount;
  let refundRef = `RF-ADM-${bookingId}-${Date.now().toString(36)}`;
  let refundLedgerStatus: "success" | "pending" = "success";

  if (!isTestEnvironment()) {
    const serverRefund = await requestServerRefund({
      bookingId,
      ...(b.paymentOrderId ? { orderId: b.paymentOrderId } : {}),
      total: b.total,
      cancellation: listing?.cancellation ?? "moderate",
      checkInDate: b.from,
      initiator: "admin",
      reason: cleanReason,
      requestedRefundAmount: reqAmount,
      ...(opts?.refundIdempotencyKey
        ? { refundIdempotencyKey: opts.refundIdempotencyKey }
        : {}),
    });
    if (serverRefund) {
      confirmedAmount = serverRefund.refundAmount;
      refundRef = serverRefund.refundRef;
      refundLedgerStatus = serverRefund.refundStatus === "refunded" ? "success" : "pending";
    }
  }

  const nextRefundTotal = Math.min(b.total, alreadyRefunded + confirmedAmount);
  const isFullRefund = nextRefundTotal >= b.total;
  const shouldCancel = isFullRefund || Boolean(opts?.cancelBooking);
  const nextStatus: BookingStatus = shouldCancel ? "cancelled" : b.status;

  if (shouldCancel) {
    bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
    emitLocks();
  }

  const travelerName =
    s.users.find((u) => u.id === b.travelerId || (b.travelerUid && u.uid === b.travelerUid))
      ?.name ?? "Гість";
  const refundPaymentId =
    alreadyRefunded === 0
      ? `R-${bookingId}`
      : `R-${bookingId}-${Date.now().toString(36)}`;

  let refundPayment: Payment | undefined;
  let updatedBookingSnap: Booking | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((prev) => {
    const current = prev.bookings.find((x) => x.id === bookingId);
    if (!current) return prev;

    const retainedGross = Math.max(0, current.total - nextRefundTotal);
    const commPct =
      typeof current.commissionPct === "number"
        ? current.commissionPct
        : current.total > 0
          ? Math.round((current.commission / current.total) * 100)
          : prev.settings.commissionPct;
    const retained = calcFinancialBreakdown(
      retainedGross,
      commPct,
      resolveProviderFeePct(prev.settings),
    );

    updatedBookingSnap = {
      ...current,
      status: nextStatus,
      paymentStatus: isFullRefund ? "refunded" : "partial_refund",
      refundAmount: nextRefundTotal,
      refundRef,
      refundReason: cleanReason,
    };

    refundPayment = {
      id: refundPaymentId,
      bookingId,
      type: "refund",
      amount: confirmedAmount,
      status: refundLedgerStatus,
      at: now(),
      party: travelerName,
      travelerUid: current.travelerUid ?? current.travelerId,
      hostUid: current.hostUid ?? current.hostId,
      ...(current.paymentOrderId ? { orderId: current.paymentOrderId } : {}),
      ...(current.paymentProvider ? { provider: current.paymentProvider } : {}),
      ...(current.paymentMode ? { mode: current.paymentMode } : {}),
      transferRef: refundRef,
      currency: current.currency ?? "UAH",
    };

    const nextPayments = isFullRefund
      ? [
          refundPayment,
          ...prev.payments.filter(
            (p) =>
              !(p.bookingId === bookingId && (p.type === "payout" || p.type === "commission")),
          ),
        ]
      : [
          refundPayment,
          ...prev.payments.map((p) => {
            if (p.bookingId !== bookingId) return p;
            if (p.type === "commission") return { ...p, amount: retained.commission };
            if (p.type === "payout") return { ...p, amount: retained.payout };
            return p;
          }),
        ];

    const label = isFullRefund
      ? `Повне повернення ${confirmedAmount} ${current.currency ?? "UAH"}`
      : `Часткове повернення ${confirmedAmount} ${current.currency ?? "UAH"}`;
    auditEntry = makeAuditEntry(prev, label, `${bookingId} — ${cleanReason}`);

    return audit(
      {
        ...prev,
        bookings: prev.bookings.map((x) => (x.id === bookingId ? updatedBookingSnap! : x)),
        payments: nextPayments,
      },
      auditEntry.action,
      auditEntry.target,
      "success",
      auditEntry,
    );
  });

  if (canWriteSupabase() && updatedBookingSnap && refundPayment) {
    void persistBookingRefundUpdate({
      booking: updatedBookingSnap,
      nextBookingStatus: nextStatus,
      nextPaymentStatus: isFullRefund ? "refunded" : "partial_refund",
      cumulativeRefunded: nextRefundTotal,
      refundRef,
      refundReason: cleanReason,
      ...(auditEntry ? { auditEntry } : {}),
      ...(authSession.uid ? { actorUid: authSession.uid } : {}),
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти повернення у Supabase");
      void refreshFromSupabase();
    });
  }

  const traveler = s.users.find((u) => u.id === b.travelerId || u.uid === b.travelerUid);
  const host = s.users.find((u) => u.id === b.hostId || u.uid === b.hostUid);
  void emitCommercialNotification({
    userId: b.travelerId,
    userUid: b.travelerUid ?? b.travelerId,
    role: "traveler",
    event: isFullRefund ? "payment_refunded" : "payment_partial_refund",
    title: isFullRefund
      ? `Повне повернення за ${bookingId}`
      : `Часткове повернення за ${bookingId}`,
    body: `Повернено ${confirmedAmount} ${b.currency ?? "UAH"}. Код: ${refundRef}. Причина: ${cleanReason}`,
    emailTo: traveler?.email,
    link: "/account/bookings",
  });
  void emitCommercialNotification({
    userId: b.hostId,
    userUid: b.hostUid ?? b.hostId,
    role: "host",
    event: isFullRefund ? "payment_refunded" : "payment_partial_refund",
    title: `Оформлено повернення за ${bookingId}`,
    body: `Повернено гостю ${confirmedAmount} ${b.currency ?? "UAH"} (${isFullRefund ? "повне" : "часткове"}). Баланс виплати перераховано.`,
    emailTo: host?.email,
    link: "/host/income",
  });

  return {
    refundAmount: confirmedAmount,
    refundTotal: nextRefundTotal,
    isFullRefund,
    refundRef,
  };
}

// ---------- Stage 2.3: Host Payout Requests & Admin Verification ----------
export function requestHostPayout(input: {
  amount: number;
  method: "iban" | "card";
  destination: string;
  okpo?: string;
  recipientName: string;
  note?: string;
}): string {
  assertCommercialWriteAllowed();
  const cleanDest = input.destination.replace(/\s+/g, "").toUpperCase();
  const cleanRecipient = input.recipientName.trim();
  const cleanOkpo = (input.okpo ?? "").trim();
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Вкажіть коректну суму виплати більше 0");
  }
  const reqValidation = validatePayoutRequisites({
    method: input.method,
    destination: cleanDest,
    recipientName: cleanRecipient,
    ...(cleanOkpo ? { okpo: cleanOkpo } : {}),
  });
  if (reqValidation) {
    throw new Error(reqValidation);
  }

  let created: PayoutRequest | null = null;
  setState((s) => {
    const me = currentUser(s);
    if (!me) throw new Error("Увійдіть у кабінет власника");
    const myBookings = s.bookings.filter((b) => isHostOfRecord(b, me));
    const myBookingIds = new Set(myBookings.map((b) => b.id));
    const myPayments = s.payments.filter((p) => myBookingIds.has(p.bookingId));
    const myRequests = (s.payoutRequests ?? []).filter((r) => isHostOfRecord(r, me));
    const balances = calcHostBalances(myBookings, myPayments, myRequests);
    if (amount > balances.availableBalance) {
      throw new Error(
        `Доступно до виплати лише ${balances.availableBalance} ${s.settings.defaultCurrency}. Сума запиту перевищує доступний баланс.`,
      );
    }

    created = {
      id: `PO-${Date.now().toString(36).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`,
      hostId: me.id,
      hostUid: me.uid ?? me.id,
      hostName: me.name,
      amount,
      currency: s.settings.defaultCurrency,
      method: input.method,
      destination: cleanDest,
      ...(cleanOkpo ? { okpo: cleanOkpo } : {}),
      recipientName: cleanRecipient,
      status: "requested",
      transferRef: "",
      note: (input.note ?? "").trim(),
      requestedAt: now(),
      processedAt: "",
      processedBy: "",
      mode: "manual_bank",
    };

    return {
      ...s,
      payoutRequests: [created, ...(s.payoutRequests ?? [])],
    };
  });

  if (canWriteSupabase() && created) {
    void persistCreatePayoutRequest(created).catch((err) => {
      reportAsyncError(err, "Не вдалося створити запит на виплату");
      void refreshFromSupabase();
    });
  }

  if (created) {
    const req = created as PayoutRequest;
    const me = currentUser(getState());
    void emitCommercialNotification({
      userId: req.hostId,
      userUid: req.hostUid,
      role: "host",
      event: "payout_requested",
      title: `Запит на виплату ${req.id} створено`,
      body: `Сума ${req.amount} ${req.currency} на ${req.destination} передана на перевірку в ROVVELA CONTROL.`,
      emailTo: me?.email,
      link: "/host/income",
    });
  }

  return (created as PayoutRequest | null)?.id ?? "";
}

export function processPayoutRequest(
  reqId: string,
  nextStatus: PayoutRequestStatus,
  opts: { transferRef?: string; note?: string; mode?: "manual_bank" | "provider_api" } = {},
) {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  const cleanRef = (opts.transferRef ?? "").trim();
  const cleanNote = (opts.note ?? "").trim();
  if (nextStatus === "paid" && cleanRef.length < 4) {
    throw new Error(
      "Для позначення виплати виконаною обов'язково вкажіть реальний номер банківського переказу або ID транзакції провайдера.",
    );
  }
  if (nextStatus === "rejected" && cleanNote.length < 4) {
    throw new Error("Вкажіть причину відхилення запиту на виплату.");
  }

  let updatedReq: PayoutRequest | undefined;
  let auditEntry: AuditEntry | undefined;

  setState((s) => {
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const nextList = (s.payoutRequests ?? []).map((r) => {
      if (r.id !== reqId) return r;
      updatedReq = {
        ...r,
        status: nextStatus,
        transferRef: cleanRef || r.transferRef,
        note: cleanNote || r.note,
        processedAt: ts,
        processedBy: actor,
        mode: opts.mode ?? r.mode,
      };
      return updatedReq;
    });
    if (!updatedReq) return s;

    const statusLabel: Record<PayoutRequestStatus, string> = {
      requested: "Запит створено",
      approved: "Схвалено запит на виплату",
      processing: "Виплата в обробці",
      paid: `Підтверджено виплату (${cleanRef})`,
      rejected: "Відхилено запит на виплату",
    };

    const notice = createNoticeRecord(
      updatedReq.hostId,
      updatedReq.hostUid,
      `${statusLabel[nextStatus]}: ${updatedReq.amount} ${updatedReq.currency} (${updatedReq.id})`,
    );
    auditEntry = makeAuditEntry(s, statusLabel[nextStatus], `${updatedReq.id} — ${updatedReq.hostName}`);
    const withNotice = notify({ ...s, payoutRequests: nextList }, updatedReq.hostId, notice.text, notice);
    return audit(withNotice, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && updatedReq) {
    void persistPayoutRequestDecision(
      updatedReq,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити статус виплати");
      void refreshFromSupabase();
    });
  }

  if (updatedReq) {
    const req = updatedReq;
    const host = getState().users.find((u) => u.id === req.hostId || u.uid === req.hostUid);
    void emitCommercialNotification({
      userId: req.hostId,
      userUid: req.hostUid,
      role: "host",
      event: `payout_${req.status}`,
      title: `Оновлення виплати ${req.id}: ${req.status}`,
      body:
        req.status === "paid"
          ? `Виплату ${req.amount} ${req.currency} підтверджено. Номер переказу: ${req.transferRef}.`
          : req.note || `Статус запиту на виплату змінено на ${req.status}.`,
      emailTo: host?.email,
      link: "/host/income",
    });
  }
}

// ---------- Stage 2.4: Unified In-App + Web Push + Honest Email Notifications ----------
function normalizeBookingDeepLink(
  link: string | undefined,
  role: Role,
  bookingId: string | undefined,
): string | undefined {
  if (!bookingId) return link;
  if (!link) return buildBookingDeepLink(role, bookingId);
  if (link.includes("booking=")) return link;
  const sep = link.includes("?") ? "&" : "?";
  return `${link}${sep}booking=${encodeURIComponent(bookingId)}`;
}

export async function emitCommercialNotification(input: {
  userId: string;
  userUid: string;
  role: Role;
  event: string;
  title: string;
  body: string;
  emailTo?: string | undefined;
  link?: string | undefined;
  bookingId?: string | undefined;
  dedupeKey?: string | undefined;
}): Promise<AppNotification> {
  // Strict deduplication: never create or dispatch duplicate reminder/lifecycle notifications
  if (input.dedupeKey) {
    const existing = (getState().notifications ?? []).find(
      (n) =>
        n.dedupeKey === input.dedupeKey &&
        n.role === input.role &&
        (n.userId === input.userId || (input.userUid && n.userUid === input.userUid)),
    );
    if (existing) {
      return existing;
    }
  }

  const deepLink = normalizeBookingDeepLink(input.link, input.role, input.bookingId);

  let emailStatus: AppNotification["emailStatus"] = "not_applicable";
  if (input.emailTo && input.emailTo.includes("@") && !isTestEnvironment()) {
    const res = await dispatchEmailNotification({
      to: input.emailTo,
      subject: `[ROVVELA] ${input.title}`,
      text: input.body,
      event: input.event,
    });
    emailStatus = res.emailStatus;
  } else if (input.emailTo && input.emailTo.includes("@")) {
    emailStatus = "queued_unconfigured";
  }

  let pushStatus: NotificationPushStatus = "not_applicable";
  if (!isTestEnvironment()) {
    // 1) Try server-side Web Push to recipient's subscribed devices
    const pushRes = await dispatchPushNotification({
      targetUserId: input.userId,
      targetUserUid: input.userUid,
      title: input.title,
      body: input.body,
      url: deepLink ?? buildBookingDeepLink(input.role, input.bookingId ?? ""),
      ...(input.dedupeKey ? { tag: input.dedupeKey } : {}),
      ...(input.bookingId ? { bookingId: input.bookingId } : {}),
    });
    pushStatus = pushRes.pushStatus;

    // 2) Also display browser Notification immediately if recipient is the currently active user
    const activeUser = currentUser(getState());
    const isRecipientActive =
      activeUser &&
      (activeUser.id === input.userId ||
        (activeUser.uid && activeUser.uid === input.userUid));
    if (isRecipientActive && pushStatus !== "sent") {
      const shown = await showBrowserNotification(
        input.title,
        input.body,
        deepLink ?? "/account/notifications",
        input.dedupeKey,
      );
      if (shown) pushStatus = "browser_shown";
    }
  }

  const notif: AppNotification = {
    id: uid("ntf"),
    userId: input.userId,
    userUid: input.userUid,
    role: input.role,
    event: input.event,
    title: input.title,
    body: input.body,
    channel: emailStatus === "sent" ? "email" : "in_app",
    emailStatus,
    pushStatus,
    ...(input.dedupeKey ? { dedupeKey: input.dedupeKey } : {}),
    ...(input.emailTo ? { emailTo: input.emailTo } : {}),
    read: false,
    createdAt: now(),
    ...(deepLink ? { link: deepLink } : {}),
    ...(input.bookingId ? { bookingId: input.bookingId } : {}),
  };

  let added = false;
  setState((s) => {
    if (
      input.dedupeKey &&
      (s.notifications ?? []).some(
        (n) =>
          n.dedupeKey === input.dedupeKey &&
          n.role === input.role &&
          (n.userId === input.userId || (input.userUid && n.userUid === input.userUid)),
      )
    ) {
      return s;
    }
    added = true;
    return {
      ...s,
      notifications: [notif, ...(s.notifications ?? [])].slice(0, 200),
    };
  });

  if (added && canWriteSupabase()) {
    void persistAppNotification(notif);
  }
  return notif;
}

export function markSingleNotificationRead(notificationId: string) {
  let changed = false;
  setState((s) => {
    const nextNotifications = (s.notifications ?? []).map((n) => {
      if (n.id === notificationId && !n.read) {
        changed = true;
        return { ...n, read: true };
      }
      return n;
    });
    const nextNotices = (s.notices ?? []).map((n) => {
      if (n.id === notificationId && !n.read) {
        changed = true;
        return { ...n, read: true };
      }
      return n;
    });
    return changed ? { ...s, notifications: nextNotifications, notices: nextNotices } : s;
  });
  if (canWriteSupabase() && changed) {
    void persistNotificationsRead([notificationId]).catch(() => {});
  }
}

export function markAppNotificationsRead(userId: string) {
  const ids: string[] = [];
  setState((s) => {
    const me = currentUser(s);
    const next = (s.notifications ?? []).map((n) => {
      const match =
        n.userId === userId ||
        n.userUid === userId ||
        (me && (n.userUid === me.uid || n.userUid === me.id || n.userId === me.id));
      if (match && !n.read) ids.push(n.id);
      return match ? { ...n, read: true } : n;
    });
    return { ...s, notifications: next };
  });
  if (canWriteSupabase() && ids.length) {
    void persistNotificationsRead(ids).catch(() => {});
  }
}

// ---------- Stage 2.5: Legal Documents & User Consent ----------
export function acceptLegalDocuments(
  version = CURRENT_LEGAL_VERSION,
  options?: { marketingConsent?: boolean; consentType?: "mandatory_registration" | "mandatory_update" },
) {
  assertVerifiedSession();
  const ts = now();
  let targetId = "";
  const createdConsents: UserLegalConsent[] = [];
  const consentType = options?.consentType ?? "mandatory_registration";

  setState((s) => {
    const me = currentUser(s);
    if (!me) return s;
    targetId = me.uid ?? me.id;
    const docs = getLegalDocList(s.legalDocs);
    for (const slug of MANDATORY_REGISTRATION_SLUGS) {
      const doc = docs.find((d) => d.slug === slug);
      createdConsents.push({
        id: uid("cns"),
        userId: me.id,
        userUid: targetId,
        userEmail: me.email,
        userName: me.name,
        documentSlug: slug,
        documentTitle: doc?.title ?? slug,
        documentVersion: doc?.version ?? version,
        consentType,
        accepted: true,
        ...(doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {}),
        acceptedAt: ts,
      });
    }
    if (typeof options?.marketingConsent === "boolean") {
      createdConsents.push({
        id: uid("cns"),
        userId: me.id,
        userUid: targetId,
        userEmail: me.email,
        userName: me.name,
        documentSlug: "marketing",
        documentTitle: "Опціональна згода на маркетингові та сервісні новини",
        documentVersion: version,
        consentType: "optional_marketing",
        accepted: options.marketingConsent,
        acceptedAt: ts,
      });
    }
    return {
      ...s,
      users: s.users.map((u) =>
        u.id === me.id
          ? {
              ...u,
              legalAcceptedAt: ts,
              legalVersion: version,
              ...(typeof options?.marketingConsent === "boolean"
                ? {
                    marketingConsent: options.marketingConsent,
                    marketingConsentUpdatedAt: ts,
                  }
                : {}),
            }
          : u,
      ),
      legalConsents: [...createdConsents, ...(s.legalConsents ?? [])],
    };
  });
  if (targetId && canWriteSupabase(false)) {
    void persistUserFields(targetId, {
      legalAcceptedAt: ts,
      legalVersion: version,
      ...(typeof options?.marketingConsent === "boolean"
        ? {
            marketingConsent: options.marketingConsent,
            marketingConsentUpdatedAt: ts,
          }
        : {}),
    }).catch(() => {});
    if (createdConsents.length) {
      void persistUserLegalConsents(createdConsents).catch(() => {});
    }
  }
}

export function acceptHostLegalAgreement(version = CURRENT_HOST_LEGAL_VERSION) {
  assertVerifiedSession();
  const ts = now();
  let targetId = "";
  let shouldUpgradeRoleToHost = false;
  const createdConsents: UserLegalConsent[] = [];

  setState((s) => {
    const me = currentUser(s);
    if (!me) return s;
    targetId = me.id;
    const isAdminAccount = authSession.isAdmin || me.role === "admin";
    shouldUpgradeRoleToHost = !isAdminAccount && me.role === "traveler";
    const docs = getLegalDocList(s.legalDocs);
    for (const slug of MANDATORY_HOST_SLUGS) {
      const doc = docs.find((d) => d.slug === slug);
      createdConsents.push({
        id: uid("cns"),
        userId: me.id,
        userUid: me.uid ?? me.id,
        userEmail: me.email,
        userName: me.name,
        documentSlug: slug,
        documentTitle: doc?.title ?? slug,
        documentVersion: doc?.version ?? version,
        consentType: "mandatory_host",
        accepted: true,
        ...(doc?.effectiveDate ? { effectiveDate: doc.effectiveDate } : {}),
        acceptedAt: ts,
      });
    }
    return {
      ...s,
      users: s.users.map((u) =>
        u.id === me.id
          ? {
              ...u,
              role: isAdminAccount ? "admin" : "host",
              canHost: true,
              hostTermsAcceptedAt: ts,
              hostTermsVersion: version,
            }
          : u,
      ),
      legalConsents: [...createdConsents, ...(s.legalConsents ?? [])],
    };
  });

  if (targetId) {
    authSession = {
      ...authSession,
      canHost: true,
      accountRole: authSession.isAdmin ? "admin" : "host",
    };
    emitAuth();
  }

  if (targetId && canWriteSupabase(false)) {
    void persistUserFields(targetId, {
      ...(shouldUpgradeRoleToHost ? { role: "host" } : {}),
      canHost: true,
      hostTermsAcceptedAt: ts,
      hostTermsVersion: version,
    }).catch(() => {});
    if (createdConsents.length) {
      void persistUserLegalConsents(createdConsents).catch(() => {});
    }
  }
}

export function updateMarketingConsent(accepted: boolean) {
  assertVerifiedSession();
  const ts = now();
  let targetId = "";
  let consentRecord: UserLegalConsent | undefined;

  setState((s) => {
    const me = currentUser(s);
    if (!me) return s;
    targetId = me.uid ?? me.id;
    consentRecord = {
      id: uid("cns"),
      userId: me.id,
      userUid: targetId,
      userEmail: me.email,
      userName: me.name,
      documentSlug: "marketing",
      documentTitle: "Опціональна згода на маркетингові та сервісні новини",
      documentVersion: CURRENT_LEGAL_VERSION,
      consentType: "optional_marketing",
      accepted,
      acceptedAt: ts,
    };
    return {
      ...s,
      users: s.users.map((u) =>
        u.id === me.id
          ? { ...u, marketingConsent: accepted, marketingConsentUpdatedAt: ts }
          : u,
      ),
      legalConsents: [consentRecord, ...(s.legalConsents ?? [])],
    };
  });

  if (targetId && canWriteSupabase(false)) {
    void persistUserFields(targetId, {
      marketingConsent: accepted,
      marketingConsentUpdatedAt: ts,
    }).catch(() => {});
    if (consentRecord) {
      void persistUserLegalConsents([consentRecord]).catch(() => {});
    }
  }
}

export function updateLegalDocument(
  slug: LegalDocSlug,
  patch: Pick<LegalDocument, "title" | "summary" | "content" | "version"> & {
    requiresLawyerReview?: boolean;
    effectiveDate?: string;
    isMandatory?: boolean;
    notifyUsersOnUpdate?: boolean;
  },
) {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "siteSettings" });
  let savedDoc: LegalDocument | undefined;
  let versionEntry: LegalDocumentVersion | undefined;
  let snapshot: AppState | undefined;
  let auditEntry: AuditEntry | undefined;
  let notifyTargets: User[] = [];

  setState((s) => {
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const baseDocs = getLegalDocList(s.legalDocs);
    const ts = now();
    const nextDocs = baseDocs.map((d) => {
      if (d.slug !== slug) return d;
      savedDoc = {
        ...d,
        title: patch.title.trim() || d.title,
        summary: patch.summary.trim(),
        content: patch.content.trim(),
        version: patch.version.trim() || d.version,
        effectiveDate: (patch.effectiveDate ?? d.effectiveDate ?? ts.slice(0, 10)).trim(),
        isMandatory: patch.isMandatory ?? d.isMandatory ?? true,
        requiresLawyerReview:
          typeof patch.requiresLawyerReview === "boolean"
            ? patch.requiresLawyerReview
            : d.requiresLawyerReview,
        updatedAt: ts,
        updatedBy: actor,
      };
      return savedDoc;
    });
    if (!savedDoc) return s;

    versionEntry = {
      id: uid("ldv"),
      slug: savedDoc.slug,
      title: savedDoc.title,
      version: savedDoc.version,
      effectiveDate: savedDoc.effectiveDate ?? ts.slice(0, 10),
      summary: savedDoc.summary,
      content: savedDoc.content,
      isMandatory: savedDoc.isMandatory !== false,
      requiresLawyerReview: savedDoc.requiresLawyerReview,
      audience: savedDoc.audience ?? "all",
      publishedAt: ts,
      publishedBy: actor,
    };

    if (patch.notifyUsersOnUpdate && savedDoc.isMandatory !== false) {
      notifyTargets = s.users.filter((u) => u.status === "active" && !u.email.endsWith(".example"));
    }

    const nextState: AppState = {
      ...s,
      legalDocs: nextDocs,
      legalDocVersions: [versionEntry, ...(s.legalDocVersions ?? [])],
    };
    snapshot = nextState;
    auditEntry = makeAuditEntry(
      s,
      `Оновлено юридичний документ (${savedDoc.version})`,
      savedDoc.title,
    );
    return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase() && savedDoc && snapshot) {
    void persistPlatformSettings(
      snapshot.settings,
      snapshot.disabledCategories,
      snapshot.regions,
      snapshot.legalDocs,
      auditEntry,
      authSession.uid ?? undefined,
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти юридичний документ");
      void refreshFromSupabase();
    });
    if (versionEntry) {
      void persistLegalDocumentVersion(versionEntry).catch(() => {});
    }
  }

  if (savedDoc && notifyTargets.length > 0) {
    const docForNotice = savedDoc;
    for (const user of notifyTargets.slice(0, 50)) {
      void emitCommercialNotification({
        userId: user.id,
        userUid: user.uid ?? user.id,
        role: user.role,
        event: "legal_document_updated",
        title: `Оновлено документ: ${docForNotice.title}`,
        body: `Опубліковано нову редакцію v${docForNotice.version} (чинна з ${docForNotice.effectiveDate ?? docForNotice.updatedAt.slice(0, 10)}). Ознайомтеся з оновленими умовами ROVVELA.`,
        emailTo: user.email,
        link: `/legal/${docForNotice.slug}`,
      }).catch(() => {});
    }
  }
}

// ---------- Direct-to-Owner Stay Verification, Disputes & Commission Management ----------

/**
 * Dual-side independent check-in confirmation (strict actor isolation).
 * - Host can ONLY confirm hostCheckInStatus; Guest can ONLY confirm travelerCheckInStatus.
 * - Neither party (nor admin) can confirm check-in on behalf of the other party.
 * - Single-side confirmation keeps status "confirmed", reminds the other side, and NEVER accrues commission.
 * - Mutual confirmation records mutualCheckInConfirmedAt & sets status "checked_in" — STILL NEVER accrues commission.
 */
export function confirmBookingCheckIn(
  bookingId: string,
  actorRole: "host" | "traveler",
  outcome: "confirmed" | "no_show" | "issue" = "confirmed",
  note = "",
): {
  status: BookingStatus;
  hostCheckInStatus: HostCheckInStatus;
  travelerCheckInStatus: TravelerCheckInStatus;
  mutualConfirmed: boolean;
  idempotent: boolean;
  commissionAccrued: false;
} {
  assertCommercialWriteAllowed();
  const cleanNote = note.trim();
  let updated: Booking | undefined;
  let idempotent = false;
  let listingTitle = "Об'єкт";

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) throw new Error("Бронювання не знайдено");
    const me = currentUser(s);

    // Strict party isolation: host cannot confirm for guest, guest cannot confirm for host, admin cannot impersonate
    if (actorRole === "host") {
      if (s.role === "traveler" || s.role === "admin" || !me || !isHostOfRecord(b, me)) {
        throw new Error("Підтвердити заселення від імені власника може лише власник цього об'єкта.");
      }
    } else {
      if (s.role === "host" || s.role === "admin" || !me || !isTravelerOfRecord(b, me)) {
        throw new Error("Підтвердити заселення від імені гостя може лише гість цього бронювання.");
      }
      if (outcome === "no_show") {
        throw new Error("Статус «Незаїзд» може зафіксувати лише власник об'єкта.");
      }
    }

    if (
      b.status === "cancelled" ||
      b.status === "rejected" ||
      b.status === "completed" ||
      b.status === "no_show"
    ) {
      throw new Error("Це бронювання вже закрито.");
    }
    if (b.status === "pending" || b.status === "awaiting_payment") {
      throw new Error("Підтвердити заселення можна лише після підтвердження бронювання власником.");
    }

    const currentHostCI: HostCheckInStatus = b.hostCheckInStatus ?? "pending";
    const currentTravCI: TravelerCheckInStatus = b.travelerCheckInStatus ?? "pending";

    // Idempotency guard: duplicate clicks return existing state without duplicating events
    if (
      (actorRole === "host" && currentHostCI === outcome) ||
      (actorRole === "traveler" && currentTravCI === outcome)
    ) {
      idempotent = true;
      updated = b;
      return s;
    }

    listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
    const ts = now();

    const nextHostCI: HostCheckInStatus = actorRole === "host" ? outcome : currentHostCI;
    const nextTravCI: TravelerCheckInStatus =
      actorRole === "traveler" ? (outcome as TravelerCheckInStatus) : currentTravCI;

    let nextStatus: BookingStatus = b.status;
    let mutualAt = b.mutualCheckInConfirmedAt;
    let events = appendBookingEvent(
      b.lifecycleEvents,
      {
        type:
          outcome === "confirmed"
            ? actorRole === "host"
              ? "host_checkin_confirmed"
              : "traveler_checkin_confirmed"
            : outcome === "no_show"
              ? "checkin_no_show_reported"
              : "checkin_issue_reported",
        actorRole,
        actorId: me.id,
        actorName: me.name,
        note:
          cleanNote ||
          (outcome === "confirmed"
            ? actorRole === "host"
              ? "Власник підтвердив заселення гостя"
              : "Гість підтвердив заселення"
            : outcome === "no_show"
              ? "Власник повідомив про незаїзд при заселенні"
              : "Повідомлено про проблему при заселенні"),
      },
      ts,
    );

    if (outcome === "no_show" || outcome === "issue") {
      nextStatus = "needs_review";
      updated = {
        ...b,
        status: nextStatus,
        hostCheckInStatus: nextHostCI,
        travelerCheckInStatus: nextTravCI,
        ...(actorRole === "host" ? { hostCheckInConfirmedAt: ts } : {}),
        ...(actorRole === "host" && cleanNote ? { hostCheckInNote: cleanNote } : {}),
        ...(actorRole === "traveler" ? { travelerCheckInConfirmedAt: ts } : {}),
        ...(actorRole === "traveler" && cleanNote ? { travelerCheckInNote: cleanNote } : {}),
        disputeType: outcome === "no_show" ? "no_show" : "stay",
        disputeReason:
          cleanNote ||
          (outcome === "no_show"
            ? "Власник повідомив про незаїзд у день заїзду"
            : "Проблема під час заселення"),
        disputeOpenedBy: actorRole,
        disputeOpenedAt: ts,
        lifecycleEvents: events,
      };
    } else if (nextHostCI === "confirmed" && nextTravCI === "confirmed") {
      nextStatus =
        b.status === "awaiting_stay_confirmation" ? "awaiting_stay_confirmation" : "checked_in";
      mutualAt = b.mutualCheckInConfirmedAt ?? ts;
      events = appendBookingEvent(
        events,
        {
          type: "mutual_checkin_confirmed",
          actorRole: "system",
          actorName: "ROVVELA",
          note: "Взаємне заселення зафіксовано обома сторонами (комісія ще не нараховується)",
        },
        ts,
      );
      updated = {
        ...b,
        status: nextStatus,
        checkedInAt: b.checkedInAt ?? ts,
        mutualCheckInConfirmedAt: mutualAt,
        hostCheckInStatus: nextHostCI,
        travelerCheckInStatus: nextTravCI,
        ...(actorRole === "host" ? { hostCheckInConfirmedAt: ts } : {}),
        ...(actorRole === "host" && cleanNote ? { hostCheckInNote: cleanNote } : {}),
        ...(actorRole === "traveler" ? { travelerCheckInConfirmedAt: ts } : {}),
        ...(actorRole === "traveler" && cleanNote ? { travelerCheckInNote: cleanNote } : {}),
        lifecycleEvents: events,
      };
    } else {
      // Single-side check-in confirmation: keep status as-is ("confirmed"), do NOT set mutualCheckInConfirmedAt, NO commission!
      updated = {
        ...b,
        hostCheckInStatus: nextHostCI,
        travelerCheckInStatus: nextTravCI,
        ...(actorRole === "host" ? { hostCheckInConfirmedAt: ts } : {}),
        ...(actorRole === "host" && cleanNote ? { hostCheckInNote: cleanNote } : {}),
        ...(actorRole === "traveler" ? { travelerCheckInConfirmedAt: ts } : {}),
        ...(actorRole === "traveler" && cleanNote ? { travelerCheckInNote: cleanNote } : {}),
        lifecycleEvents: events,
      };
    }

    return {
      ...s,
      bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
    };
  });

  if (!idempotent && canWriteSupabase() && updated) {
    void persistConfirmCheckIn({
      bookingId,
      outcome,
      ...(cleanNote ? { note: cleanNote } : {}),
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти підтвердження заселення");
      void refreshFromSupabase();
    });
  }

  if (!idempotent && updated) {
    const bSnap = updated;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);

    if (outcome === "no_show" || outcome === "issue") {
      const msg = `Зафіксовано проблему при заселенні за бронюванням ${bSnap.id} («${listingTitle}»): ${bSnap.disputeReason ?? "потрібна перевірка"}.`;
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "checkin_issue_reported",
        title: `Перевірка заселення (${bSnap.id})`,
        body: msg,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `checkin_issue:traveler:${bSnap.id}:${actorRole}`,
      });
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "checkin_issue_reported",
        title: `Перевірка заселення (${bSnap.id})`,
        body: msg,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `checkin_issue:host:${bSnap.id}:${actorRole}`,
      });
    } else if (bSnap.mutualCheckInConfirmedAt) {
      // Mutual check-in completed
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "mutual_checkin_confirmed",
        title: `Взаємне заселення підтверджено (${bSnap.id})`,
        body: `І ви, і власник підтвердили заселення в «${listingTitle}» (${bSnap.from} — ${bSnap.to}). Гарного відпочинку!`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `mutual_checkin:traveler:${bSnap.id}`,
      });
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "mutual_checkin_confirmed",
        title: `Взаємне заселення зафіксовано (${bSnap.id})`,
        body: `Взаємне заселення гостя у «${listingTitle}» підтверджено обома сторонами. Після виїзду (${bSnap.to}) підтвердіть завершення проживання.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `mutual_checkin:host:${bSnap.id}`,
      });
    } else if (actorRole === "host") {
      // Host confirmed first -> remind traveler to confirm check-in
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "checkin_counterpart_reminder",
        title: `Власник підтвердив заселення (${bSnap.id})`,
        body: `Власник «${listingTitle}» уже підтвердив ваш заїзд. Будь ласка, натисніть «Підтвердити заселення» у вашому бронюванні.`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `checkin_counterpart_reminder:traveler:${bSnap.id}`,
      });
    } else {
      // Traveler confirmed first -> remind host to confirm check-in
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "checkin_counterpart_reminder",
        title: `Гість підтвердив заселення (${bSnap.id})`,
        body: `Гість уже підтвердив заселення в «${listingTitle}». Натисніть «Підтвердити заселення», щоб зафіксувати взаємний заїзд.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `checkin_counterpart_reminder:host:${bSnap.id}`,
      });
    }
  }

  return {
    status: updated?.status ?? "confirmed",
    hostCheckInStatus: updated?.hostCheckInStatus ?? "pending",
    travelerCheckInStatus: updated?.travelerCheckInStatus ?? "pending",
    mutualConfirmed: Boolean(updated?.mutualCheckInConfirmedAt),
    idempotent,
    commissionAccrued: false,
  };
}

/** Legacy helper preserved for backward compatibility with existing tests; sets host check-in & checked_in without accruing commission. */
export function markBookingCheckedIn(bookingId: string): void {
  assertCommercialWriteAllowed();
  let updated: Booking | undefined;
  let listingTitle = "Об'єкт";

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) throw new Error("Бронювання не знайдено");
    const me = currentUser(s);
    const admin = isAdminActor(s);
    if (!admin && (!me || !isHostOfRecord(b, me))) {
      throw new Error("Позначити заселення може лише власник об'єкта або адміністратор.");
    }
    if (b.status !== "confirmed") {
      throw new Error("Позначити заселення можна лише для підтвердженого бронювання.");
    }
    listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
    const ts = now();
    updated = {
      ...b,
      status: "checked_in",
      checkedInAt: ts,
      hostCheckInStatus: "confirmed",
      hostCheckInConfirmedAt: ts,
      lifecycleEvents: appendBookingEvent(
        b.lifecycleEvents,
        {
          type: "host_checkin_confirmed",
          actorRole: admin ? "admin" : "host",
          ...(me?.id ? { actorId: me.id } : {}),
          ...(me?.name ? { actorName: me.name } : {}),
          note: "Власник позначив заселення гостя",
        },
        ts,
      ),
    };
    return {
      ...s,
      bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
    };
  });

  if (canWriteSupabase() && updated) {
    void persistMarkCheckedIn(bookingId).catch((err) => {
      reportAsyncError(err, "Не вдалося зафіксувати заселення гостя");
      void refreshFromSupabase();
    });
  }

  if (updated) {
    const bSnap = updated;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    void emitCommercialNotification({
      userId: bSnap.travelerId,
      userUid: bSnap.travelerUid ?? bSnap.travelerId,
      role: "traveler",
      event: "booking_checked_in",
      title: `Заселення підтверджено (${bSnap.id})`,
      body: `Власник підтвердив ваше заселення в «${listingTitle}» (${bSnap.from} — ${bSnap.to}). Підтвердіть заїзд зі свого боку у картці бронювання.`,
      emailTo: traveler?.email,
      link: buildBookingDeepLink("traveler", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `booking_checked_in:traveler:${bSnap.id}`,
    });
  }
}

/**
 * Host updates direct-to-owner payment status (awaiting_onsite / owner_confirmed / unconfirmed / disputed).
 * Note: owner_confirmed is explicitly an owner's declaration, not a bank confirmation of transfer.
 */
export function updateHostPaymentStatus(
  bookingId: string,
  status: HostPaymentStatus,
  note = "",
): void {
  assertCommercialWriteAllowed();
  const cleanNote = note.trim();
  let updated: Booking | undefined;
  let accruedCommission: CommissionEntry | null = null;
  let listingTitle = "Об'єкт";

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) throw new Error("Бронювання не знайдено");
    const me = currentUser(s);
    const admin = isAdminActor(s);
    if (!admin && (!me || !isHostOfRecord(b, me))) {
      throw new Error("Статус прямої оплати може оновлювати лише власник об'єкта або адміністратор.");
    }
    if (b.status === "cancelled" || b.status === "rejected" || b.status === "no_show") {
      throw new Error("Оплата не застосовується до скасованого або незаїзного бронювання.");
    }
    if (
      b.status === "completed" &&
      status !== "disputed" &&
      status !== "owner_confirmed"
    ) {
      throw new Error(
        "Оплата за завершеним бронюванням уже зафіксована; при розбіжності відкрийте спір.",
      );
    }
    listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
    const ts = now();
    updated = {
      ...b,
      hostPaymentStatus: status,
      ...(status === "owner_confirmed"
        ? {
            hostPaymentConfirmedAt: ts,
            stayVerifiedAt: b.stayVerifiedAt ?? ts,
            stayVerifiedBy: b.stayVerifiedBy ?? ("host_payment" as const),
            ...(b.commissionEligible === undefined || b.commissionEligible === null
              ? { commissionEligible: true }
              : {}),
          }
        : {}),
      ...(cleanNote ? { hostPaymentNote: cleanNote } : {}),
      ...(status === "disputed"
        ? {
            status: "needs_review" as BookingStatus,
            disputeType: "payment" as BookingDisputeType,
            disputeReason: cleanNote || "Спір щодо оплати на місці",
            disputeOpenedBy: admin ? ("admin" as Role) : ("host" as Role),
            disputeOpenedAt: ts,
          }
        : {}),
    };
    let nextState: AppState = {
      ...s,
      bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
    };
    // If owner confirms receiving on-site payment on an already-completed stay after checkout,
    // actual stay is verified -> accrue ROVVELA commission strictly once.
    if (
      status === "owner_confirmed" &&
      updated.status === "completed" &&
      updated.commissionEligible !== false &&
      !hasOpenBookingIssueOrDispute(updated)
    ) {
      const accrued = accrueCommissionInState(nextState, updated);
      nextState = accrued.nextState;
      accruedCommission = accrued.createdEntry;
      if (accruedCommission) {
        updated = {
          ...updated,
          lifecycleEvents: appendBookingEvent(
            updated.lifecycleEvents,
            {
              type: "commission_accrued",
              actorRole: "system",
              actorName: "ROVVELA",
              note: `Нараховано комісію ${accruedCommission.commissionAmount} ${accruedCommission.currency} (${accruedCommission.commissionPct}%) після підтвердження отримання оплати`,
            },
            ts,
          ),
        };
        nextState = {
          ...nextState,
          bookings: nextState.bookings.map((x) => (x.id === bookingId ? updated! : x)),
        };
      }
    }
    return nextState;
  });

  if (canWriteSupabase() && updated) {
    void persistUpdateHostPaymentStatus(bookingId, status, cleanNote).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити статус оплати власнику");
      void refreshFromSupabase();
    });
  }

  if (updated && accruedCommission) {
    const bSnap = updated;
    const entry = accruedCommission as CommissionEntry;
    const sNow = getState();
    const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
    void emitCommercialNotification({
      userId: bSnap.hostId,
      userUid: bSnap.hostUid ?? bSnap.hostId,
      role: "host",
      event: "commission_accrued",
      title: `Нараховано комісію за ${bSnap.id}`,
      body: `Проживання в «${listingTitle}» підтверджено. Нараховано комісію ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%). Перейдіть у розділ «Взаєморозрахунки» (сплатити до ${entry.dueAt}).`,
      emailTo: host?.email,
      link: buildBookingDeepLink("host", bSnap.id, "commissions"),
      bookingId: bSnap.id,
      dedupeKey: `commission_accrued:host:${bSnap.id}`,
    });
  }

  if (updated && status === "disputed") {
    const bSnap = updated;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    void emitCommercialNotification({
      userId: bSnap.travelerId,
      userUid: bSnap.travelerUid ?? bSnap.travelerId,
      role: "traveler",
      event: "booking_dispute_opened",
      title: `Відкрито перевірку оплати (${bSnap.id})`,
      body: `Власник повідомив про спір щодо оплати за «${listingTitle}». Бронювання передано на перевірку адміністратору ROVVELA.`,
      emailTo: traveler?.email,
      link: "/account/bookings",
      bookingId: bSnap.id,
    });
  }
}

/**
 * Simplified owner-only post-checkout stay confirmation.
 * - Available strictly to the property owner and strictly on/after check-out date (`refDate >= booking.to`).
 * - "confirmed" ("Проживання відбулося"): sets booking to "completed" and accrues ROVVELA commission strictly once.
 *   Never auto-sets direct payment flags (`paymentStatus` / `hostPaymentStatus`).
 * - "no_show" ("Проживання не відбулося"): closes booking as "no_show" with zero commission, records reason, frees dates.
 * - Completely idempotent on repeated clicks.
 */
export function submitStayConfirmation(
  bookingId: string,
  actorRole: "traveler" | "host",
  outcome: "confirmed" | "no_show" | "early_checkout" | "issue",
  opts?: { note?: string; actualNights?: number; referenceDate?: string },
): { status: BookingStatus; commissionAccrued: boolean; idempotent?: boolean } {
  assertCommercialWriteAllowed();
  const cleanNote = (opts?.note ?? "").trim();
  const refDate =
    opts?.referenceDate && isValidISODate(opts.referenceDate)
      ? opts.referenceDate
      : toISODate(new Date());
  let updated: Booking | undefined;
  let idempotent = false;
  let accruedCommission: CommissionEntry | null = null;
  let listingTitle = "Об'єкт";

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) throw new Error("Бронювання не знайдено");
    const me = currentUser(s);

    if (actorRole !== "host") {
      throw new Error(
        "Підтвердження факту проживання після дати виїзду виконує лише власник житла.",
      );
    }
    if (s.role === "traveler" || s.role === "admin" || !me || !isHostOfRecord(b, me)) {
      throw new Error("Підтвердити підсумок проживання може лише власник цього об'єкта.");
    }
    if (outcome !== "confirmed" && outcome !== "no_show") {
      throw new Error(
        "Доступні лише два підсумки: «Проживання відбулося» або «Проживання не відбулося».",
      );
    }

    const alreadyVerifiedCompleted =
      b.status === "completed" &&
      (b.hostStayConfirmation === "confirmed" || Boolean(b.stayVerifiedAt));
    const isUnverifiedAutoCompleted =
      b.status === "completed" &&
      !b.stayVerifiedAt &&
      b.hostStayConfirmation !== "confirmed";

    if (alreadyVerifiedCompleted && outcome === "confirmed") {
      idempotent = true;
      updated = b;
      return s;
    }
    if (b.status === "no_show" && outcome === "no_show") {
      idempotent = true;
      updated = b;
      return s;
    }
    if (
      b.status === "cancelled" ||
      b.status === "rejected" ||
      b.status === "no_show" ||
      (b.status === "completed" && !isUnverifiedAutoCompleted)
    ) {
      throw new Error("Це бронювання вже закрито.");
    }
    if (b.status === "pending" || b.status === "awaiting_payment") {
      throw new Error("Підтвердити проживання можна лише після підтвердження бронювання.");
    }
    if (refDate < b.to && !hasCheckoutTimePassed(b, refDate)) {
      throw new Error("Підтвердити підсумок проживання можна лише після настання дати виїзду.");
    }

    listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
    const ts = now();

    if (outcome === "confirmed") {
      let events = appendBookingEvent(
        b.lifecycleEvents,
        {
          type: "host_stay_confirmed",
          actorRole: "host",
          ...(me?.id ? { actorId: me.id } : {}),
          ...(me?.name ? { actorName: me.name } : {}),
          note: cleanNote || "Власник підтвердив, що проживання відбулося",
        },
        ts,
      );
      if (b.status !== "completed") {
        events = appendBookingEvent(
          events,
          {
            type: "stay_completed",
            actorRole: "system",
            actorName: "ROVVELA",
            note: "Бронювання завершено після підтвердження власником",
          },
          ts,
        );
      }

      // Direct guest-to-owner payment is coordinated directly between parties;
      // never auto-mutate paymentStatus or hostPaymentStatus on stay confirmation.
      updated = {
        ...b,
        status: "completed",
        completedAt: b.completedAt ?? ts,
        hostStayConfirmation: "confirmed",
        hostStayConfirmedAt: ts,
        stayVerifiedAt: ts,
        stayVerifiedBy: "host",
        commissionEligible: true,
        ...(cleanNote ? { hostStayNote: cleanNote } : {}),
        lifecycleEvents: events,
      };

      let nextState: AppState = {
        ...s,
        bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
      };

      const accrued = accrueCommissionInState(nextState, updated, refDate);
      nextState = accrued.nextState;
      accruedCommission = accrued.createdEntry;
      if (accruedCommission) {
        updated = {
          ...updated,
          lifecycleEvents: appendBookingEvent(
            updated.lifecycleEvents,
            {
              type: "commission_accrued",
              actorRole: "system",
              actorName: "ROVVELA",
              note: `Нараховано комісію ${accruedCommission.commissionAmount} ${accruedCommission.currency} (${accruedCommission.commissionPct}%)`,
            },
            ts,
          ),
        };
        nextState = {
          ...nextState,
          bookings: nextState.bookings.map((x) => (x.id === bookingId ? updated! : x)),
        };
      }
      return nextState;
    }

    // outcome === "no_show" ("Проживання не відбулося"): close booking with zero commission
    const noShowNote =
      cleanNote || "Власник зазначив, що проживання не відбулося. Комісія не нараховується.";
    const events = appendBookingEvent(
      b.lifecycleEvents,
      {
        type: "booking_no_show",
        actorRole: "host",
        ...(me?.id ? { actorId: me.id } : {}),
        ...(me?.name ? { actorName: me.name } : {}),
        note: noShowNote,
      },
      ts,
    );

    updated = {
      ...b,
      status: "no_show",
      hostStayConfirmation: "no_show",
      hostStayConfirmedAt: ts,
      commissionEligible: false,
      ...(cleanNote ? { hostStayNote: cleanNote } : {}),
      lifecycleEvents: events,
    };

    return {
      ...s,
      bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
    };
  });

  if (!idempotent && updated && updated.status === "no_show") {
    bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
    emitLocks();
  }

  if (!idempotent && canWriteSupabase() && updated) {
    void persistSubmitStayConfirmation({
      bookingId,
      actorRole: "host",
      outcome,
      ...(cleanNote ? { note: cleanNote } : {}),
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти підтвердження проживання");
      void refreshFromSupabase();
    });
  }

  if (!idempotent && updated) {
    const bSnap = updated;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
    if (bSnap.status === "completed") {
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "booking_completed",
        title: `Проживання ${bSnap.id} завершено`,
        body: `Власник підтвердив завершення проживання в «${listingTitle}». Дякуємо за подорож з ROVVELA — ви можете залишити відгук.`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_completed:traveler:${bSnap.id}`,
      });
      if (accruedCommission) {
        const entry = accruedCommission as CommissionEntry;
        void emitCommercialNotification({
          userId: bSnap.hostId,
          userUid: bSnap.hostUid ?? bSnap.hostId,
          role: "host",
          event: "commission_accrued",
          title: `Нараховано комісію за ${bSnap.id}`,
          body: `Проживання в «${listingTitle}» завершено. Нараховано комісію ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%). Перейдіть у розділ «Взаєморозрахунки» (сплатити до ${entry.dueAt}).`,
          emailTo: host?.email,
          link: buildBookingDeepLink("host", bSnap.id, "commissions"),
          bookingId: bSnap.id,
          dedupeKey: `commission_accrued:host:${bSnap.id}`,
        });
      }
    } else if (bSnap.status === "no_show") {
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "booking_no_show",
        title: `Проживання не відбулося (${bSnap.id})`,
        body: `Бронювання «${listingTitle}» закрито як таке, що не відбулося. Комісія ROVVELA не нараховується.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_no_show:host:${bSnap.id}`,
      });
      void emitCommercialNotification({
        userId: bSnap.travelerId,
        userUid: bSnap.travelerUid ?? bSnap.travelerId,
        role: "traveler",
        event: "booking_no_show",
        title: `Бронювання ${bSnap.id} закрито`,
        body: `Власник зазначив, що проживання в «${listingTitle}» (${bSnap.from} — ${bSnap.to}) не відбулося.`,
        emailTo: traveler?.email,
        link: buildBookingDeepLink("traveler", bSnap.id),
        bookingId: bSnap.id,
        dedupeKey: `booking_no_show:traveler:${bSnap.id}`,
      });
    }
  }

  return {
    status: updated?.status ?? "awaiting_stay_confirmation",
    commissionAccrued: Boolean(accruedCommission),
    ...(idempotent ? { idempotent: true } : {}),
  };
}

/** Explicit convenience helper for the two post-checkout owner actions. */
export function confirmOwnerStayOutcome(
  bookingId: string,
  outcome: "completed" | "no_show",
  opts?: { note?: string; referenceDate?: string },
): { status: BookingStatus; commissionAccrued: boolean; idempotent?: boolean } {
  return submitStayConfirmation(
    bookingId,
    "host",
    outcome === "completed" ? "confirmed" : "no_show",
    opts,
  );
}

/** Traveler, host, or admin opens a payment/stay/no_show/early_checkout dispute on a booking. */
export function openBookingDispute(
  bookingId: string,
  disputeType: BookingDisputeType,
  reason: string,
): void {
  assertCommercialWriteAllowed();
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new Error("Опишіть причину спору (щонайменше 5 символів).");
  }
  let updated: Booking | undefined;
  let listingTitle = "Об'єкт";

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) throw new Error("Бронювання не знайдено");
    const me = currentUser(s);
    const admin = isAdminActor(s);
    const isHost = Boolean(me && isHostOfRecord(b, me));
    const isTraveler = Boolean(me && isTravelerOfRecord(b, me));
    if (!admin && !isHost && !isTraveler) {
      throw new Error("Відкрити спір може лише учасник бронювання або адміністратор.");
    }
    listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
    const ts = now();
    const openedBy: Role = admin ? "admin" : isHost ? "host" : "traveler";
    updated = {
      ...b,
      status: "needs_review",
      disputeType,
      disputeReason: cleanReason,
      disputeOpenedBy: openedBy,
      disputeOpenedAt: ts,
      ...(disputeType === "payment" ? { hostPaymentStatus: "disputed" as HostPaymentStatus } : {}),
      lifecycleEvents: appendBookingEvent(
        b.lifecycleEvents,
        {
          type: "dispute_opened",
          actorRole: openedBy,
          ...(me?.id ? { actorId: me.id } : {}),
          ...(me?.name ? { actorName: me.name } : {}),
          note: cleanReason,
          meta: { disputeType },
        },
        ts,
      ),
    };
    return {
      ...s,
      bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
    };
  });

  if (canWriteSupabase() && updated) {
    void persistOpenBookingDispute(bookingId, disputeType, cleanReason).catch((err) => {
      reportAsyncError(err, "Не вдалося відкрити спір по бронюванню");
      void refreshFromSupabase();
    });
  }

  if (updated) {
    const bSnap = updated;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
    const body = `Відкрито спір щодо бронювання ${bSnap.id} («${listingTitle}»): ${cleanReason}. Передано адміністратору ROVVELA CONTROL.`;
    void emitCommercialNotification({
      userId: bSnap.travelerId,
      userUid: bSnap.travelerUid ?? bSnap.travelerId,
      role: "traveler",
      event: "booking_dispute_opened",
      title: `Спір по бронюванню ${bSnap.id}`,
      body,
      emailTo: traveler?.email,
      link: buildBookingDeepLink("traveler", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `dispute_opened:traveler:${bSnap.id}`,
    });
    void emitCommercialNotification({
      userId: bSnap.hostId,
      userUid: bSnap.hostUid ?? bSnap.hostId,
      role: "host",
      event: "booking_dispute_opened",
      title: `Спір по бронюванню ${bSnap.id}`,
      body,
      emailTo: host?.email,
      link: buildBookingDeepLink("host", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `dispute_opened:host:${bSnap.id}`,
    });
    void emitCommercialNotification({
      userId: "admin",
      userUid: "admin",
      role: "admin",
      event: "booking_dispute_opened",
      title: `Новий спір по бронюванню ${bSnap.id}`,
      body,
      link: buildBookingDeepLink("admin", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `dispute_opened:admin:${bSnap.id}`,
    });
  }
}

/** Admin resolves a disputed / needs_review booking with audit log and optional commission accrual. */
export function resolveBookingDispute(
  bookingId: string,
  finalStatus: "completed" | "early_checkout" | "cancelled" | "no_show",
  resolution: string,
  opts?: { accrueCommission?: boolean; adjustedTotal?: number },
): void {
  assertCommercialWriteAllowed({
    adminOnly: true,
    permission: ["usersListings", "commissionsFinance"],
  });
  const cleanResolution = resolution.trim();
  if (cleanResolution.length < 5) {
    throw new Error("Вкажіть обґрунтування рішення адміністратора (щонайменше 5 символів).");
  }
  const canAccrueForStatus = finalStatus === "completed" || finalStatus === "early_checkout";
  const shouldAccrue =
    canAccrueForStatus && (opts?.accrueCommission ?? finalStatus === "completed");
  let updated: Booking | undefined;
  let accruedCommission: CommissionEntry | null = null;
  let listingTitle = "Об'єкт";

  setState((s) => {
    const b = s.bookings.find((x) => x.id === bookingId);
    if (!b) throw new Error("Бронювання не знайдено");
    listingTitle = s.listings.find((l) => l.id === b.listingId)?.title ?? "Об'єкт";
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const adjustedTotal =
      opts?.adjustedTotal !== undefined && Number.isFinite(opts.adjustedTotal) && opts.adjustedTotal >= 0
        ? Math.round(opts.adjustedTotal)
        : undefined;
    const actorUser = currentUser(s);
    // Never auto-set paymentStatus = "paid" or hostPaymentStatus = "owner_confirmed".
    // Explicitly lock commissionEligible so subsequent Cron runs NEVER override admin's accrueCommission = false decision!
    updated = {
      ...b,
      status: finalStatus,
      ...(finalStatus === "completed" ? { completedAt: b.completedAt ?? ts } : {}),
      commissionEligible: Boolean(canAccrueForStatus && shouldAccrue),
      ...(canAccrueForStatus && shouldAccrue
        ? {
            stayVerifiedAt: b.stayVerifiedAt ?? ts,
            stayVerifiedBy: b.stayVerifiedBy ?? ("admin" as const),
          }
        : {}),
      ...((finalStatus === "cancelled" || finalStatus === "no_show") &&
      (b.hostPaymentStatus === "awaiting_onsite" || b.hostPaymentStatus === "disputed")
        ? { hostPaymentStatus: "unconfirmed" as const }
        : {}),
      disputeResolution: cleanResolution,
      disputeResolvedBy: actor,
      disputeResolvedAt: ts,
      ...(adjustedTotal !== undefined ? { actualTotal: adjustedTotal } : {}),
      lifecycleEvents: appendBookingEvent(
        b.lifecycleEvents,
        {
          type: "dispute_resolved",
          actorRole: "admin",
          ...(actorUser?.id ? { actorId: actorUser.id } : {}),
          actorName: actor,
          note: `Рішення адміністратора (${finalStatus}): ${cleanResolution}`,
          meta: {
            finalStatus,
            accrueCommission: shouldAccrue,
            ...(adjustedTotal !== undefined ? { adjustedTotal } : {}),
          },
        },
        ts,
      ),
    };
    let nextState: AppState = {
      ...s,
      bookings: s.bookings.map((x) => (x.id === bookingId ? updated! : x)),
    };
    if (canAccrueForStatus && shouldAccrue) {
      const accrued = accrueCommissionInState(nextState, updated);
      nextState = accrued.nextState;
      accruedCommission = accrued.createdEntry;
      if (accruedCommission) {
        updated = {
          ...updated,
          lifecycleEvents: appendBookingEvent(
            updated.lifecycleEvents,
            {
              type: "commission_accrued",
              actorRole: "system",
              actorName: "ROVVELA",
              note: `За рішенням адміністратора нараховано комісію ${accruedCommission.commissionAmount} ${accruedCommission.currency}`,
            },
            ts,
          ),
        };
        nextState = {
          ...nextState,
          bookings: nextState.bookings.map((x) => (x.id === bookingId ? updated! : x)),
        };
      }
    }
    const entry = makeAuditEntry(
      nextState,
      `Вирішено спір по бронюванню -> ${finalStatus}`,
      `${bookingId} (${cleanResolution})`,
    );
    return audit(nextState, entry.action, entry.target, "success", entry);
  });

  if (finalStatus === "cancelled" || finalStatus === "no_show") {
    bookingLocks = bookingLocks.filter((lk) => lk.bookingId !== bookingId);
    emitLocks();
  }

  if (canWriteSupabase() && updated) {
    void persistResolveBookingDispute({
      bookingId,
      finalStatus,
      resolution: cleanResolution,
      accrueCommission: shouldAccrue,
      ...(opts?.adjustedTotal !== undefined ? { adjustedTotal: opts.adjustedTotal } : {}),
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти рішення по спору");
      void refreshFromSupabase();
    });
  }

  if (updated) {
    const bSnap = updated;
    const sNow = getState();
    const traveler = sNow.users.find(
      (u) => u.id === bSnap.travelerId || u.uid === bSnap.travelerUid,
    );
    const host = sNow.users.find((u) => u.id === bSnap.hostId || u.uid === bSnap.hostUid);
    const body = `Адміністратор ROVVELA завершив перевірку бронювання ${bSnap.id} («${listingTitle}»). Підсумковий статус: ${finalStatus}. Рішення: ${cleanResolution}`;
    void emitCommercialNotification({
      userId: bSnap.travelerId,
      userUid: bSnap.travelerUid ?? bSnap.travelerId,
      role: "traveler",
      event: "booking_dispute_resolved",
      title: `Рішення по спору (${bSnap.id})`,
      body,
      emailTo: traveler?.email,
      link: buildBookingDeepLink("traveler", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `dispute_resolved:traveler:${bSnap.id}:${finalStatus}`,
    });
    void emitCommercialNotification({
      userId: bSnap.hostId,
      userUid: bSnap.hostUid ?? bSnap.hostId,
      role: "host",
      event: "booking_dispute_resolved",
      title: `Рішення по спору (${bSnap.id})`,
      body,
      emailTo: host?.email,
      link: buildBookingDeepLink("host", bSnap.id),
      bookingId: bSnap.id,
      dedupeKey: `dispute_resolved:host:${bSnap.id}:${finalStatus}`,
    });
    if (accruedCommission) {
      const cEntry = accruedCommission as CommissionEntry;
      void emitCommercialNotification({
        userId: bSnap.hostId,
        userUid: bSnap.hostUid ?? bSnap.hostId,
        role: "host",
        event: "commission_accrued",
        title: `Нараховано комісію за ${bSnap.id}`,
        body: `За результатами перевірки нараховано комісію ${cEntry.commissionAmount} ${cEntry.currency}. Строк сплати: до ${cEntry.dueAt}.`,
        emailTo: host?.email,
        link: buildBookingDeepLink("host", bSnap.id, "commissions"),
        bookingId: bSnap.id,
        dedupeKey: `commission_accrued:host:${bSnap.id}`,
      });
    }
  }
}

function diffIsoDays(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso.slice(0, 10)}T00:00:00.000Z`);
  const toMs = Date.parse(`${toIso.slice(0, 10)}T00:00:00.000Z`);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return 0;
  return Math.floor((toMs - fromMs) / 86_400_000);
}

/**
 * Deterministic multi-stage overdue commission escalation schedule derived from `overdueRestrictionDays`.
 * Ensures a transparent reminder -> warning -> final warning -> automatic restriction sequence.
 */
export function getCommissionDelinquencyStages(overdueRestrictionDays = 14): {
  restrictDays: number;
  stage1OverdueDay: number;
  stage2WarningDay: number | null;
  stage3FinalWarningDay: number | null;
} {
  const restrictDays = Math.max(1, Math.round(Number(overdueRestrictionDays) || 14));
  const stage1OverdueDay = 1;
  const stage2WarningDay = restrictDays >= 4 ? Math.max(2, Math.floor(restrictDays / 2)) : null;
  const candidateFinal = restrictDays >= 2 ? restrictDays - 1 : null;
  const stage3FinalWarningDay =
    candidateFinal !== null &&
    candidateFinal > stage1OverdueDay &&
    (stage2WarningDay === null || candidateFinal > stage2WarningDay)
      ? candidateFinal
      : null;
  return {
    restrictDays,
    stage1OverdueDay,
    stage2WarningDay,
    stage3FinalWarningDay,
  };
}

/** Identifies whether a host's booking restriction is related to overdue commission debt (not an unrelated moderation ban). */
function isCommissionRelatedRestriction(
  user: Pick<User, "newBookingsRestricted" | "restrictionReason"> | undefined,
): boolean {
  if (!user?.newBookingsRestricted) return false;
  const reason = (user.restrictionReason ?? "").trim();
  if (!reason) return true;
  return /коміс|заборгован|простроч|commission|overdue/i.test(reason);
}

/** Checks whether a host still has any open non-test overdue commission balance. */
function hasOpenOverdueCommissionDebt(
  entries: CommissionEntry[],
  hostId: string,
  hostUid: string | undefined,
  referenceDateIso: string,
): boolean {
  const refDay = referenceDateIso.slice(0, 10);
  return entries.some((c) => {
    if (c.isTest) return false;
    const matchesHost = c.hostId === hostId || (Boolean(hostUid) && c.hostUid === hostUid);
    if (!matchesHost) return false;
    if (c.status === "paid" || c.status === "waived" || c.status === "cancelled") return false;
    const remaining = Math.max(0, c.commissionAmount - c.paidAmount);
    if (remaining <= 0) return false;
    return c.status === "overdue" || c.dueAt.slice(0, 10) < refDay;
  });
}

/**
 * Admin confirms receipt of host's commission transfer (partial or full).
 * Commissions are NEVER auto-marked as paid without explicit confirmation & transfer reference.
 * When confirmed payment settles all overdue commission debt of a restricted host, NEW-booking
 * restrictions are automatically lifted, logged in audit, and communicated to the host.
 */
export function recordCommissionPayment(
  entryId: string,
  input: { amount: number; paymentDate: string; reference: string; note?: string },
): string {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Сума підтвердженого переказу повинна бути більшою за 0.");
  }
  const cleanRef = input.reference.trim();
  if (cleanRef.length < 3) {
    throw new Error("Вкажіть номер платіжного доручення, референс або примітку переказу (мін. 3 символи).");
  }
  const paymentDate = isValidISODate(input.paymentDate)
    ? input.paymentDate
    : toISODate(new Date());
  const cleanNote = (input.note ?? "").trim();

  let createdPayment: CommissionPayment | undefined;
  let updatedEntry: CommissionEntry | undefined;
  let autoRestoredHost: User | undefined;
  let autoRestoreAudit: AuditEntry | undefined;

  setState((s) => {
    const entry = (s.commissionEntries ?? []).find((c) => c.id === entryId);
    if (!entry) throw new Error("Запис комісії не знайдено.");
    if (entry.status === "cancelled" || entry.status === "waived") {
      throw new Error("Неможливо зафіксувати оплату для скасованої комісії.");
    }
    const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
    if (remaining <= 0) {
      throw new Error("Цю комісію вже повністю оплачено.");
    }
    if (amount > remaining) {
      throw new Error(
        `Сума переказу (${amount}) перевищує залишок боргу (${remaining} ${entry.currency}).`,
      );
    }
    const duplicateRef = (s.commissionPayments ?? []).some(
      (p) =>
        p.commissionEntryId === entry.id &&
        p.reference.trim().toLowerCase() === cleanRef.toLowerCase(),
    );
    if (duplicateRef) {
      throw new Error(
        `Платіж із референсом «${cleanRef}» вже підтверджено для цього нарахування (захист від повторної оплати).`,
      );
    }

    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const newPaid = entry.paidAmount + amount;
    const isFull = newPaid >= entry.commissionAmount;
    const todayIso = ts.slice(0, 10);
    const nextStatus: CommissionEntry["status"] = isFull
      ? "paid"
      : entry.dueAt < todayIso
        ? "overdue"
        : "partial";

    updatedEntry = {
      ...entry,
      paidAmount: newPaid,
      status: nextStatus,
      ...(isFull ? { paidAt: ts } : {}),
      updatedAt: ts,
    };

    createdPayment = {
      id: uid("cp"),
      commissionEntryId: entry.id,
      bookingId: entry.bookingId,
      hostId: entry.hostId,
      ...(entry.hostUid ? { hostUid: entry.hostUid } : {}),
      amount,
      currency: entry.currency,
      paymentDate,
      reference: cleanRef,
      note: cleanNote,
      confirmedBy: actor,
      ...(authSession.uid ? { confirmedByUid: authSession.uid } : {}),
      createdAt: ts,
    };

    const nextEntries = (s.commissionEntries ?? []).map((c) =>
      c.id === entryId ? updatedEntry! : c,
    );

    const hostUser = s.users.find(
      (u) => u.id === entry.hostId || (entry.hostUid && u.uid === entry.hostUid),
    );
    const shouldLiftRestriction =
      isFull &&
      Boolean(hostUser) &&
      isCommissionRelatedRestriction(hostUser) &&
      !hasOpenOverdueCommissionDebt(nextEntries, hostUser!.id, hostUser!.uid, todayIso);

    const nextUsers = shouldLiftRestriction
      ? s.users.map((u) => {
          if (u.id !== hostUser!.id) return u;
          const copy: User = { ...u, newBookingsRestricted: false };
          delete copy.restrictionReason;
          delete copy.restrictedAt;
          return copy;
        })
      : s.users;

    if (shouldLiftRestriction && hostUser) {
      autoRestoredHost = hostUser;
    }

    let nextState: AppState = {
      ...s,
      commissionEntries: nextEntries,
      commissionPayments: [createdPayment, ...(s.commissionPayments ?? [])],
      users: nextUsers,
    };
    const auditRec = makeAuditEntry(
      nextState,
      `Підтверджено отримання комісії: ${amount} ${entry.currency}`,
      `${entry.bookingId} (ref: ${cleanRef})`,
    );
    nextState = audit(nextState, auditRec.action, auditRec.target, "success", auditRec);

    if (shouldLiftRestriction && hostUser) {
      const liftAudit = makeAuditEntry(
        nextState,
        "Автоматично знято обмеження нових бронювань після підтвердження оплати комісії",
        `${hostUser.name} (${entry.bookingId}, ref: ${cleanRef})`,
      );
      autoRestoreAudit = liftAudit;
      nextState = audit(nextState, liftAudit.action, liftAudit.target, "success", liftAudit);
    }

    return nextState;
  });

  if (canWriteSupabase() && createdPayment) {
    void persistRecordCommissionPayment({
      entryId,
      amount,
      paymentDate,
      reference: cleanRef,
      note: cleanNote,
    }).catch((err) => {
      reportAsyncError(err, "Не вдалося зафіксувати отримання комісії");
      void refreshFromSupabase();
    });
  }

  if (canWriteSupabase() && autoRestoredHost) {
    const restoredSnap = autoRestoredHost;
    void persistSetHostBookingRestriction(
      restoredSnap.id,
      false,
      "Автоматичне зняття обмеження після підтвердження оплати комісії",
    ).catch((err) => {
      reportAsyncError(err, "Не вдалося автоматично зняти обмеження власника");
      void refreshFromSupabase();
    });
    if (autoRestoreAudit) {
      void persistAuditOnly(autoRestoreAudit, authSession.uid ?? undefined).catch(() => {});
    }
  }

  if (updatedEntry && createdPayment) {
    const entrySnap = updatedEntry;
    const host = getState().users.find(
      (u) => u.id === entrySnap.hostId || u.uid === entrySnap.hostUid,
    );
    const remainingAfter = Math.max(0, entrySnap.commissionAmount - entrySnap.paidAmount);
    void emitCommercialNotification({
      userId: entrySnap.hostId,
      userUid: entrySnap.hostUid ?? entrySnap.hostId,
      role: "host",
      event: "commission_payment_confirmed",
      title: `Підтверджено оплату комісії (${entrySnap.bookingId})`,
      body: `Отримано ${amount} ${entrySnap.currency} (референс: ${cleanRef}). ${
        remainingAfter === 0
          ? "Комісію повністю сплачено."
          : `Залишок до сплати: ${remainingAfter} ${entrySnap.currency}.`
      }`,
      emailTo: host?.email,
      link: "/host/commissions",
      bookingId: entrySnap.bookingId,
    });
  }

  if (autoRestoredHost && updatedEntry) {
    const hostSnap = autoRestoredHost;
    void emitCommercialNotification({
      userId: hostSnap.id,
      userUid: hostSnap.uid ?? hostSnap.id,
      role: "host",
      event: "host_bookings_restored",
      title: "Прийом нових бронювань автоматично відновлено",
      body: `Оплату комісії за бронювання ${updatedEntry.bookingId} підтверджено (референс: ${cleanRef}). Прострочену заборгованість погашено — обмеження на прийом нових бронювань знято автоматично.`,
      emailTo: hostSnap.email,
      link: "/host/commissions",
      bookingId: updatedEntry.bookingId,
    });
  }

  return createdPayment?.id ?? "";
}

const SETTLEMENT_CLAIM_PREFIX = "[SETTLEMENT_CLAIM]";
const SETTLEMENT_PAYLOAD_PREFIX = "__ROVVELA_SETTLEMENT_CLAIM__:";
const SETTLEMENT_REVIEW_PREFIX = "__ROVVELA_SETTLEMENT_REVIEW__:";

/** Identifies internal settlement payment claim records stored in support_requests with strict RLS. */
export function isSettlementClaimTicket(t: Pick<Ticket, "subject">): boolean {
  return typeof t.subject === "string" && t.subject.startsWith(SETTLEMENT_CLAIM_PREFIX);
}

/** Parses a support_requests record into a typed CommissionSettlementClaim. */
export function parseSettlementClaim(
  ticket: Ticket,
  users: User[] = [],
): CommissionSettlementClaim | null {
  if (!isSettlementClaimTicket(ticket)) return null;
  const firstMsg = ticket.messages[0]?.text ?? "";
  if (!firstMsg.startsWith(SETTLEMENT_PAYLOAD_PREFIX)) return null;
  try {
    const raw = JSON.parse(firstMsg.slice(SETTLEMENT_PAYLOAD_PREFIX.length)) as Record<
      string,
      unknown
    >;
    const commissionEntryId = String(raw["commissionEntryId"] ?? "").trim();
    const bookingId = String(raw["bookingId"] ?? "").trim();
    const amount = Number(raw["amount"] ?? 0);
    if (!commissionEntryId || !bookingId || !Number.isFinite(amount) || amount <= 0) return null;

    let status: CommissionClaimStatus = "pending_review";
    let reviewedAt: string | undefined;
    let reviewedBy: string | undefined;
    let rejectionReason: string | undefined;

    for (let i = ticket.messages.length - 1; i >= 1; i -= 1) {
      const m = ticket.messages[i];
      if (!m || !m.text.startsWith(SETTLEMENT_REVIEW_PREFIX)) continue;
      try {
        const rev = JSON.parse(m.text.slice(SETTLEMENT_REVIEW_PREFIX.length)) as Record<
          string,
          unknown
        >;
        if (rev["status"] === "approved" || rev["status"] === "rejected") {
          status = rev["status"];
          reviewedAt = typeof rev["reviewedAt"] === "string" ? rev["reviewedAt"] : m.at;
          reviewedBy = typeof rev["reviewedBy"] === "string" ? rev["reviewedBy"] : undefined;
          rejectionReason =
            typeof rev["rejectionReason"] === "string" ? rev["rejectionReason"] : undefined;
          break;
        }
      } catch {
        // ignore malformed review entry
      }
    }

    const host = users.find(
      (u) => u.id === ticket.userId || (ticket.userUid && u.uid === ticket.userUid),
    );
    const method: CommissionPaymentMethod =
      raw["method"] === "hosted_link"
        ? "hosted_link"
        : raw["method"] === "card_transfer"
          ? "card_transfer"
          : "bank_transfer";
    const currency =
      raw["currency"] === "EUR" || raw["currency"] === "USD" ? raw["currency"] : "UAH";

    const rawAllocations = Array.isArray(raw["allocations"])
      ? (raw["allocations"] as Array<Record<string, unknown>>)
          .map((item) => ({
            commissionEntryId: String(item["commissionEntryId"] ?? "").trim(),
            bookingId: String(item["bookingId"] ?? "").trim(),
            allocatedAmount: Math.round(Number(item["allocatedAmount"] ?? 0)),
          }))
          .filter((a) => a.commissionEntryId && a.bookingId && a.allocatedAmount > 0)
      : undefined;
    const rawRequisites =
      raw["requisitesSnapshot"] && typeof raw["requisitesSnapshot"] === "object"
        ? (raw["requisitesSnapshot"] as OperatorRequisitesSnapshot)
        : undefined;

    return {
      id: ticket.id,
      ticketId: ticket.id,
      commissionEntryId,
      bookingId,
      hostId: String(raw["hostId"] ?? ticket.userId),
      ...(ticket.userUid ? { hostUid: ticket.userUid } : {}),
      hostName: String(raw["hostName"] ?? host?.name ?? ticket.userId),
      amount,
      currency,
      method,
      paymentDate: String(raw["paymentDate"] ?? ticket.updatedAt.slice(0, 10)),
      reference: String(raw["reference"] ?? ""),
      note: String(raw["note"] ?? ""),
      status,
      submittedAt: ticket.messages[0]?.at ?? ticket.updatedAt,
      ...(reviewedAt ? { reviewedAt } : {}),
      ...(reviewedBy ? { reviewedBy } : {}),
      ...(rejectionReason ? { rejectionReason } : {}),
      ...(raw["isBatch"] === true ? { isBatch: true } : {}),
      ...(rawAllocations && rawAllocations.length > 0 ? { allocations: rawAllocations } : {}),
      ...(rawRequisites ? { requisitesSnapshot: rawRequisites } : {}),
    };
  } catch {
    return null;
  }
}

function buildOperatorRequisitesSnapshot(
  settings: Settings,
  method: CommissionPaymentMethod,
  capturedAt: string,
): OperatorRequisitesSnapshot {
  return {
    capturedAt,
    method,
    ...(settings.operatorIban ? { iban: settings.operatorIban } : {}),
    ...(settings.operatorBankCard ? { bankCard: settings.operatorBankCard } : {}),
    ...(settings.operatorCardHolder ? { cardHolder: settings.operatorCardHolder } : {}),
    ...(settings.operatorBankName ? { bankName: settings.operatorBankName } : {}),
    ...(settings.operatorMfo ? { mfo: settings.operatorMfo } : {}),
    ...(settings.operatorLegalName ? { legalName: settings.operatorLegalName } : {}),
    ...(settings.operatorEdrpou ? { edrpou: settings.operatorEdrpou } : {}),
    ...(settings.operatorPaymentPurposeTemplate
      ? { purposeTemplate: settings.operatorPaymentPurposeTemplate }
      : {}),
    ...(settings.operatorPaymentNote ? { paymentNote: settings.operatorPaymentNote } : {}),
    ...(settings.operatorCommissionPaymentUrl
      ? { commissionPaymentUrl: settings.operatorCommissionPaymentUrl }
      : {}),
  };
}

/** Computes total amount already locked by pending_review claims (both single & batch) for a given commission entry. */
export function getPendingClaimAmountForEntry(s: AppState, entryId: string): number {
  const claims = getCommissionSettlementClaims(s);
  let sum = 0;
  for (const cl of claims) {
    if (cl.status !== "pending_review") continue;
    if (cl.allocations && cl.allocations.length > 0) {
      for (const al of cl.allocations) {
        if (al.commissionEntryId === entryId) sum += al.allocatedAmount;
      }
    } else if (cl.commissionEntryId === entryId) {
      sum += cl.amount;
    }
  }
  return sum;
}

/** Returns all host commission payment claims (dedicated table + legacy channel), sorted newest-first. */
export function getCommissionSettlementClaims(s: AppState): CommissionSettlementClaim[] {
  const byId = new Map<string, CommissionSettlementClaim>();
  for (const cl of s.settlementClaims ?? []) {
    byId.set(cl.id, cl);
  }
  for (const t of s.tickets) {
    const parsed = parseSettlementClaim(t, s.users);
    if (parsed && !byId.has(parsed.id)) {
      byId.set(parsed.id, parsed);
    }
  }
  return Array.from(byId.values()).sort((a, b) =>
    (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""),
  );
}

/**
 * Host submits a commission payment confirmation (bank transfer by IBAN or hosted payment link).
 * Strictly validates ownership, remaining balance, and protects against duplicate claims.
 * Persists to Supabase `commission_settlement_claims` when provisioned, or seamlessly falls back
 * to RLS-protected `support_requests`, and notifies Admin for verification.
 */
export function submitHostCommissionPaymentClaim(
  entryId: string,
  input: {
    amount: number;
    paymentDate: string;
    reference: string;
    method: CommissionPaymentMethod;
    note?: string;
  },
): string {
  assertCommercialWriteAllowed();
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Сума оплати повинна бути більшою за 0.");
  }
  const cleanRef = input.reference.trim();
  if (cleanRef.length < 3) {
    throw new Error("Вкажіть номер платіжного доручення або референс (мін. 3 символи).");
  }
  const paymentDate = isValidISODate(input.paymentDate)
    ? input.paymentDate
    : toISODate(new Date());
  const cleanNote = (input.note ?? "").trim();

  let createdClaim: CommissionSettlementClaim | null = null;
  let createdTicket: Ticket | null = null;
  let createdAudit: AuditEntry | undefined;
  let targetEntry: CommissionEntry | undefined;
  let hostName = "";
  const useDedicated = canWriteSupabase() && isDedicatedSettlementClaimsTableAvailable();

  setState((s) => {
    const me = currentUser(s);
    if (!me) throw new Error("Увійдіть у профіль власника для підтвердження оплати.");

    const entry = (s.commissionEntries ?? []).find((c) => c.id === entryId);
    if (!entry) throw new Error("Нарахування комісії не знайдено.");

    const isOwner =
      entry.hostId === me.id ||
      (Boolean(me.uid) && (entry.hostUid === me.uid || entry.hostId === me.uid));
    if (!isOwner && !authSession.isAdmin && s.role !== "admin") {
      throw new Error("Ви можете підтверджувати оплату лише за власними нарахуваннями.");
    }
    if (entry.status === "paid" || entry.status === "waived" || entry.status === "cancelled") {
      throw new Error("Це нарахування вже закрито або повністю оплачено.");
    }

    const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
    if (remaining <= 0) {
      throw new Error("Заборгованість за цим бронюванням відсутня.");
    }
    if (amount > remaining) {
      throw new Error(
        `Сума (${amount} ${entry.currency}) перевищує залишок заборгованості (${remaining} ${entry.currency}).`,
      );
    }

    const existingConfirmedRef = (s.commissionPayments ?? []).some(
      (p) =>
        p.commissionEntryId === entry.id &&
        p.reference.trim().toLowerCase() === cleanRef.toLowerCase(),
    );
    if (existingConfirmedRef) {
      throw new Error(`Переказ із референсом «${cleanRef}» вже підтверджено раніше.`);
    }

    const existingClaims = getCommissionSettlementClaims(s).filter(
      (cl) => cl.status === "pending_review",
    );
    if (
      existingClaims.some(
        (cl) =>
          (cl.commissionEntryId === entry.id ||
            cl.allocations?.some((a) => a.commissionEntryId === entry.id)) &&
          cl.reference.trim().toLowerCase() === cleanRef.toLowerCase(),
      )
    ) {
      throw new Error(
        `Заявка з референсом «${cleanRef}» вже надіслана та очікує підтвердження адміністратора.`,
      );
    }
    const pendingSum = getPendingClaimAmountForEntry(s, entry.id);
    if (pendingSum + amount > remaining) {
      throw new Error(
        `За цим нарахуванням уже є заявка на ${pendingSum} ${entry.currency} на перевірці. Неможливо подати повторну оплату понад залишок (${remaining} ${entry.currency}).`,
      );
    }

    targetEntry = entry;
    hostName = me.name;
    const ts = now();
    const claimId = `SET-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
    const requisitesSnapshot = buildOperatorRequisitesSnapshot(s.settings, input.method, ts);
    const allocations: CommissionClaimAllocation[] = [
      { commissionEntryId: entry.id, bookingId: entry.bookingId, allocatedAmount: amount },
    ];

    const resolvedHostUid = me.uid ?? entry.hostUid;
    const newClaim: CommissionSettlementClaim = {
      id: claimId,
      ticketId: claimId,
      commissionEntryId: entry.id,
      bookingId: entry.bookingId,
      hostId: entry.hostId,
      ...(resolvedHostUid ? { hostUid: resolvedHostUid } : {}),
      hostName: me.name,
      amount,
      currency: entry.currency,
      method: input.method,
      paymentDate,
      reference: cleanRef,
      note: cleanNote,
      status: "pending_review",
      submittedAt: ts,
      isBatch: false,
      allocations,
      requisitesSnapshot,
    };
    createdClaim = newClaim;

    const payload = {
      commissionEntryId: entry.id,
      bookingId: entry.bookingId,
      hostId: entry.hostId,
      hostName: me.name,
      amount,
      currency: entry.currency,
      method: input.method,
      paymentDate,
      reference: cleanRef,
      note: cleanNote,
      isBatch: false,
      allocations,
      requisitesSnapshot,
    };

    if (!useDedicated) {
      createdTicket = {
        id: claimId,
        userId: me.id,
        userUid: me.uid ?? me.id,
        from: "host",
        subject: `${SETTLEMENT_CLAIM_PREFIX} ${entry.bookingId} · ${amount} ${entry.currency}`,
        status: "open",
        updatedAt: ts,
        messages: [
          {
            from: "user",
            text: `${SETTLEMENT_PAYLOAD_PREFIX}${JSON.stringify(payload)}`,
            at: ts,
          },
        ],
      };
    }

    const nextState: AppState = {
      ...s,
      settlementClaims: [newClaim, ...(s.settlementClaims ?? [])],
      tickets: createdTicket ? [createdTicket, ...s.tickets] : s.tickets,
    };
    const auditRec = makeAuditEntry(
      nextState,
      `Власник надіслав підтвердження оплати комісії: ${amount} ${entry.currency}`,
      `${entry.bookingId} (ref: ${cleanRef})`,
    );
    createdAudit = auditRec;
    return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
  });

  if (canWriteSupabase() && createdClaim !== null) {
    const claimSnap = createdClaim as CommissionSettlementClaim;
    if (useDedicated) {
      void persistNewSettlementClaim(claimSnap, createdAudit, authSession.uid ?? undefined)
        .then((savedDedicated) => {
          if (!savedDedicated && createdTicket) {
            return persistNewTicket(createdTicket);
          }
          return undefined;
        })
        .catch((err) => {
          reportAsyncError(err, "Не вдалося зберегти заявку на підтвердження оплати комісії");
          void refreshFromSupabase();
        });
    } else if (createdTicket) {
      void persistNewTicket(createdTicket).catch((err) => {
        reportAsyncError(err, "Не вдалося зберегти заявку на підтвердження оплати комісії");
        void refreshFromSupabase();
      });
    }
  }

  if (targetEntry) {
    const entrySnap = targetEntry;
    const admins = getState().users.filter((u) => u.role === "admin");
    for (const adm of admins) {
      void emitCommercialNotification({
        userId: adm.id,
        userUid: adm.uid ?? adm.id,
        role: "admin",
        event: "commission_claim_submitted",
        title: `Очікує підтвердження оплати комісії (${entrySnap.bookingId})`,
        body: `Власник ${hostName} повідомив про оплату ${amount} ${entrySnap.currency} (референс: ${cleanRef}). Перевірте надходження в розділі «Взаєморозрахунки».`,
        emailTo: adm.email,
        link: "/control/commissions",
        bookingId: entrySnap.bookingId,
      });
    }
  }

  return (createdClaim as CommissionSettlementClaim | null)?.id ?? "";
}

/**
 * Host submits ONE combined (batch) commission payment covering all (or selected)
 * unpaid/partial/overdue commission accruals in a single transfer.
 * - Allocates oldest-due accruals first (supports full total debt OR partial payment with accurate remainder)
 * - Blocks double-paying accruals already covered by pending claims or already paid
 * - Snapshots current platform requisites so future requisite changes never mutate historical records
 */
export function submitCombinedCommissionPaymentClaim(input: {
  amount?: number;
  entryIds?: string[];
  paymentDate: string;
  reference: string;
  method: CommissionPaymentMethod;
  note?: string;
}): string {
  assertCommercialWriteAllowed();
  const cleanRef = input.reference.trim();
  if (cleanRef.length < 3) {
    throw new Error("Вкажіть номер платіжного доручення або референс (мін. 3 символи).");
  }
  const paymentDate = isValidISODate(input.paymentDate)
    ? input.paymentDate
    : toISODate(new Date());
  const cleanNote = (input.note ?? "").trim();

  let createdClaim: CommissionSettlementClaim | null = null;
  let createdTicket: Ticket | null = null;
  let createdAudit: AuditEntry | undefined;
  let hostName = "";
  let coveredCount = 0;
  let finalAmount = 0;
  const useDedicated = canWriteSupabase() && isDedicatedSettlementClaimsTableAvailable();

  setState((s) => {
    const me = currentUser(s);
    if (!me) throw new Error("Увійдіть у профіль власника для оплати комісії.");

    const hostEntries = (s.commissionEntries ?? [])
      .filter((c) => {
        if (c.isTest) return false;
        const owned =
          c.hostId === me.id ||
          (Boolean(me.uid) && (c.hostUid === me.uid || c.hostId === me.uid));
        if (!owned && !authSession.isAdmin && s.role !== "admin") return false;
        if (input.entryIds && input.entryIds.length > 0 && !input.entryIds.includes(c.id)) {
          return false;
        }
        return !["paid", "waived", "cancelled"].includes(c.status);
      })
      .sort(
        (a, b) =>
          (a.dueAt || a.createdAt).localeCompare(b.dueAt || b.createdAt) ||
          (a.createdAt || "").localeCompare(b.createdAt || "") ||
          a.id.localeCompare(b.id),
      );

    if (hostEntries.length === 0) {
      throw new Error("Відсутні відкриті нарахування комісії для зведеної оплати.");
    }

    const hostId = hostEntries[0]!.hostId;
    if (hostEntries.some((c) => c.hostId !== hostId)) {
      throw new Error("Зведений платіж може об'єднувати лише нарахування одного власника.");
    }

    const allClaims = getCommissionSettlementClaims(s);
    if (
      allClaims.some(
        (cl) =>
          cl.hostId === hostId &&
          cl.status !== "rejected" &&
          cl.reference.trim().toLowerCase() === cleanRef.toLowerCase(),
      ) ||
      (s.commissionPayments ?? []).some(
        (p) =>
          p.hostId === hostId &&
          p.reference.trim().toLowerCase() === cleanRef.toLowerCase(),
      )
    ) {
      throw new Error(`Переказ із референсом «${cleanRef}» вже зареєстровано раніше.`);
    }

    const availablePerEntry = hostEntries
      .map((entry) => {
        const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
        const pendingLocked = getPendingClaimAmountForEntry(s, entry.id);
        const available = Math.max(0, remaining - pendingLocked);
        return { entry, available };
      })
      .filter((item) => item.available > 0);

    const totalAvailable = availablePerEntry.reduce((acc, item) => acc + item.available, 0);
    if (totalAvailable <= 0) {
      throw new Error(
        "Усі відкриті нарахування вже очікують підтвердження адміністратора. Повторна подача заблокована.",
      );
    }

    const requestedAmount =
      input.amount !== undefined ? Math.round(Number(input.amount)) : totalAvailable;
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      throw new Error("Сума оплати повинна бути більшою за 0.");
    }
    if (requestedAmount > totalAvailable) {
      throw new Error(
        `Сума (${requestedAmount} UAH) перевищує доступний до сплати залишок заборгованості (${totalAvailable} UAH).`,
      );
    }

    let toAllocate = requestedAmount;
    const allocations: CommissionClaimAllocation[] = [];
    for (const { entry, available } of availablePerEntry) {
      if (toAllocate <= 0) break;
      const alloc = Math.min(available, toAllocate);
      if (alloc > 0) {
        allocations.push({
          commissionEntryId: entry.id,
          bookingId: entry.bookingId,
          allocatedAmount: alloc,
        });
        toAllocate -= alloc;
      }
    }

    if (allocations.length === 0 || toAllocate > 0) {
      throw new Error("Не вдалося розподілити суму між відкритими нарахуваннями.");
    }

    const ts = now();
    const claimId = `BATCH-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
    const primary = allocations[0]!;
    const currency = hostEntries[0]!.currency;
    const requisitesSnapshot = buildOperatorRequisitesSnapshot(s.settings, input.method, ts);
    const resolvedHostUid = me.uid ?? hostEntries[0]!.hostUid;

    hostName = me.name;
    coveredCount = allocations.length;
    finalAmount = requestedAmount;

    const newClaim: CommissionSettlementClaim = {
      id: claimId,
      ticketId: claimId,
      commissionEntryId: primary.commissionEntryId,
      bookingId:
        allocations.length > 1
          ? `Зведений (${allocations.length} бронювань)`
          : primary.bookingId,
      hostId,
      ...(resolvedHostUid ? { hostUid: resolvedHostUid } : {}),
      hostName: me.name,
      amount: requestedAmount,
      currency,
      method: input.method,
      paymentDate,
      reference: cleanRef,
      note: cleanNote,
      status: "pending_review",
      submittedAt: ts,
      isBatch: allocations.length > 1,
      allocations,
      requisitesSnapshot,
    };
    createdClaim = newClaim;

    const payload = {
      commissionEntryId: newClaim.commissionEntryId,
      bookingId: newClaim.bookingId,
      hostId,
      hostName: me.name,
      amount: requestedAmount,
      currency,
      method: input.method,
      paymentDate,
      reference: cleanRef,
      note: cleanNote,
      isBatch: newClaim.isBatch,
      allocations,
      requisitesSnapshot,
    };

    if (!useDedicated) {
      createdTicket = {
        id: claimId,
        userId: me.id,
        userUid: me.uid ?? me.id,
        from: "host",
        subject: `${SETTLEMENT_CLAIM_PREFIX} Зведений платіж (${allocations.length}) · ${requestedAmount} ${currency}`,
        status: "open",
        updatedAt: ts,
        messages: [
          {
            from: "user",
            text: `${SETTLEMENT_PAYLOAD_PREFIX}${JSON.stringify(payload)}`,
            at: ts,
          },
        ],
      };
    }

    const nextState: AppState = {
      ...s,
      settlementClaims: [newClaim, ...(s.settlementClaims ?? [])],
      tickets: createdTicket ? [createdTicket, ...s.tickets] : s.tickets,
    };
    const auditRec = makeAuditEntry(
      nextState,
      `Власник подав зведений платіж комісії (${allocations.length} бронювань): ${requestedAmount} ${currency}`,
      `${allocations.map((a) => a.bookingId).join(", ")} (ref: ${cleanRef})`,
    );
    createdAudit = auditRec;
    return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
  });

  if (canWriteSupabase() && createdClaim !== null) {
    const claimSnap = createdClaim as CommissionSettlementClaim;
    if (useDedicated) {
      void persistNewSettlementClaim(claimSnap, createdAudit, authSession.uid ?? undefined)
        .then((savedDedicated) => {
          if (!savedDedicated && createdTicket) {
            return persistNewTicket(createdTicket);
          }
          return undefined;
        })
        .catch((err) => {
          reportAsyncError(err, "Не вдалося зберегти зведений платіж комісії");
          void refreshFromSupabase();
        });
    } else if (createdTicket) {
      void persistNewTicket(createdTicket).catch((err) => {
        reportAsyncError(err, "Не вдалося зберегти зведений платіж комісії");
        void refreshFromSupabase();
      });
    }
  }

  if (createdClaim) {
    const admins = getState().users.filter((u) => u.role === "admin");
    for (const adm of admins) {
      void emitCommercialNotification({
        userId: adm.id,
        userUid: adm.uid ?? adm.id,
        role: "admin",
        event: "commission_claim_submitted",
        title: `Зведений платіж комісії очікує перевірки (${coveredCount} бронювань)`,
        body: `Власник ${hostName} повідомив про зведений переказ ${finalAmount} UAH (референс: ${cleanRef}). Перевірте надходження в розділі «Взаєморозрахунки».`,
        emailTo: adm.email,
        link: "/control/commissions",
      });
    }
  }

  return (createdClaim as CommissionSettlementClaim | null)?.id ?? "";
}

/**
 * Admin approves a host's pending commission payment claim (single OR combined batch):
 * atomically validates all covered accruals, records verified payments in commission_payments
 * & updates commission_entries without double-closing, marks claim approved, and notifies host.
 */
export function approveCommissionSettlementClaim(claimId: string, adminNote = ""): string {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  const snap = getState();
  const claim = getCommissionSettlementClaims(snap).find((c) => c.id === claimId);
  if (!claim) throw new Error("Заявку на підтвердження оплати не знайдено.");
  if (claim.status !== "pending_review") {
    throw new Error("Цю заявку вже оброблено.");
  }

  const allocations: CommissionClaimAllocation[] =
    claim.allocations && claim.allocations.length > 0
      ? claim.allocations
      : [
          {
            commissionEntryId: claim.commissionEntryId,
            bookingId: claim.bookingId,
            allocatedAmount: claim.amount,
          },
        ];

  // Pre-validate every covered accrual BEFORE recording any payment (all-or-nothing safety)
  for (const item of allocations) {
    const entry = (snap.commissionEntries ?? []).find((c) => c.id === item.commissionEntryId);
    if (!entry) {
      throw new Error(`Нарахування ${item.commissionEntryId} не знайдено.`);
    }
    if (entry.status === "paid" || entry.status === "waived" || entry.status === "cancelled") {
      throw new Error(
        `Нарахування за бронюванням ${entry.bookingId} вже закрито. Повторне списання заблоковано.`,
      );
    }
    const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
    if (item.allocatedAmount > remaining) {
      throw new Error(
        `Розподілена сума (${item.allocatedAmount} ${entry.currency}) перевищує залишок (${remaining} ${entry.currency}) за бронюванням ${entry.bookingId}.`,
      );
    }
  }

  const combinedNote = [claim.note, adminNote.trim()].filter(Boolean).join(" · ");
  const defaultMethodNote =
    claim.method === "hosted_link"
      ? claim.isBatch
        ? "Зведена онлайн-оплата комісії"
        : "Онлайн-оплата комісії"
      : claim.method === "card_transfer"
        ? claim.isBatch
          ? "Зведений переказ комісії на банківську картку"
          : "Переказ на банківську картку"
        : claim.isBatch
          ? "Зведений банківський переказ комісії (IBAN)"
          : "Банківський переказ IBAN";

  const paymentIds: string[] = [];
  const updatedAllocations: CommissionClaimAllocation[] = [];
  for (const item of allocations) {
    const pid = recordCommissionPayment(item.commissionEntryId, {
      amount: item.allocatedAmount,
      paymentDate: claim.paymentDate,
      reference: claim.reference,
      note: combinedNote || defaultMethodNote,
    });
    paymentIds.push(pid);
    updatedAllocations.push({ ...item, paymentId: pid });
  }
  const paymentId = paymentIds[0] ?? "";

  const hasLegacyTicket = snap.tickets.some((t) => t.id === claimId);
  let nextPatch:
    | Partial<{ status: Ticket["status"]; messages: Ticket["messages"]; updatedAt: string }>
    | undefined;
  let auditEntry: AuditEntry | undefined;
  let reviewedAt = "";
  let reviewedBy = "Адміністратор";

  setState((s) => {
    const ts = now();
    reviewedAt = ts;
    const actor = currentUser(s)?.name ?? "Адміністратор";
    reviewedBy = actor;
    const reviewMsg = {
      from: "support" as const,
      text: `${SETTLEMENT_REVIEW_PREFIX}${JSON.stringify({
        status: "approved",
        paymentId,
        paymentIds,
        reviewedBy: actor,
        reviewedAt: ts,
      })}`,
      at: ts,
    };
    const nextClaims = (s.settlementClaims ?? []).map((cl) =>
      cl.id === claimId
        ? {
            ...cl,
            status: "approved" as const,
            paymentId,
            paymentIds,
            allocations: updatedAllocations,
            reviewedBy: actor,
            reviewedAt: ts,
          }
        : cl,
    );
    const nextTickets = s.tickets.map((t) => {
      if (t.id !== claimId) return t;
      const messages = [...t.messages, reviewMsg];
      nextPatch = { status: "resolved", messages, updatedAt: ts };
      return { ...t, status: "resolved" as const, messages, updatedAt: ts };
    });
    const nextState: AppState = { ...s, settlementClaims: nextClaims, tickets: nextTickets };
    auditEntry = makeAuditEntry(
      nextState,
      claim.isBatch
        ? `Підтверджено зведений платіж комісії ${claim.amount} ${claim.currency} (${allocations.length} бронювань)`
        : `Підтверджено заявку на оплату комісії ${claim.amount} ${claim.currency}`,
      `${allocations.map((a) => a.bookingId).join(", ")} (ref: ${claim.reference})`,
    );
    return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase()) {
    const hasDedicatedRow = (snap.settlementClaims ?? []).some((c) => c.id === claimId);
    if (hasDedicatedRow && isDedicatedSettlementClaimsTableAvailable()) {
      void persistSettlementClaimDecision(
        claimId,
        { status: "approved", reviewedBy, reviewedAt, paymentId },
        auditEntry,
        authSession.uid ?? undefined,
      ).catch((err) => {
        reportAsyncError(err, "Не вдалося оновити статус заявки");
        void refreshFromSupabase();
      });
    }
    if (hasLegacyTicket && nextPatch) {
      void persistTicketPatch(
        claimId,
        nextPatch,
        hasDedicatedRow ? undefined : auditEntry,
        authSession.uid ?? undefined,
      ).catch((err) => {
        reportAsyncError(err, "Не вдалося оновити статус заявки");
        void refreshFromSupabase();
      });
    }
  }

  return paymentId;
}

// =============================================================================
// iCal Calendar Sync Store Actions (Tokens, External Feeds, Imported Blocks)
// =============================================================================

export function getOrCreateListingIcalToken(listingId: string): string {
  assertCommercialWriteAllowed();
  let token = "";
  setState((s) => {
    const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);
    if (target.icalExportToken) {
      token = target.icalExportToken;
      return s;
    }
    token = generateIcalExportToken();
    const ts = now();
    return patchListing(s, listingId, (l) => ({
      ...l,
      icalExportToken: token,
      icalExportTokenRotatedAt: ts,
      updatedAt: ts,
    }));
  });
  return token;
}

export function rotateListingIcalToken(listingId: string): string {
  assertCommercialWriteAllowed();
  let nextToken = "";
  setState((s) => {
    const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);
    nextToken = generateIcalExportToken();
    const ts = now();
    const next = patchListing(s, listingId, (l) => ({
      ...l,
      icalExportToken: nextToken,
      icalExportTokenRotatedAt: ts,
      updatedAt: ts,
    }));
    return audit(next, "Оновлено (відкликано) секретний iCal-токен експорту", listingId, "success");
  });
  return nextToken;
}

export function addListingIcalFeed(
  listingId: string,
  input: { feedUrl: string; label?: string; sourcePlatform?: IcalSourcePlatform },
): IcalFeed {
  assertCommercialWriteAllowed();
  const checked = validateIcalFeedUrl(input.feedUrl);
  if (!checked.ok || !checked.normalizedUrl) {
    throw new Error(checked.error ?? "Невалідний URL iCal-календаря");
  }
  const normalizedUrl = checked.normalizedUrl;
  let createdFeed: IcalFeed | null = null;
  setState((s) => {
    const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);
    const existing = target.icalFeeds ?? [];
    if (existing.some((f) => f.feedUrl.toLowerCase() === normalizedUrl.toLowerCase())) {
      throw new Error("Цей iCal URL вже додано до об'єкта.");
    }
    const ts = now();
    const platform = input.sourcePlatform ?? detectIcalSourcePlatform(normalizedUrl);
    const defaultLabel =
      platform === "airbnb" ? "Airbnb" : platform === "booking" ? "Booking.com" : "Зовнішній календар";
    const feed: IcalFeed = {
      id: uid("ical"),
      listingId,
      sourcePlatform: platform,
      label: input.label?.trim() || defaultLabel,
      feedUrl: normalizedUrl,
      enabled: true,
      lastSyncStatus: "idle",
      eventsCount: 0,
      createdAt: ts,
      updatedAt: ts,
    };
    createdFeed = feed;
    return patchListing(s, listingId, (l) => ({
      ...l,
      icalFeeds: [...(l.icalFeeds ?? []), feed],
      updatedAt: ts,
    }));
  });
  return createdFeed!;
}

export function updateListingIcalFeed(
  listingId: string,
  feedId: string,
  patch: { feedUrl?: string; label?: string; sourcePlatform?: IcalSourcePlatform; enabled?: boolean },
): void {
  assertCommercialWriteAllowed();
  let normalizedUrl: string | undefined;
  if (patch.feedUrl !== undefined) {
    const checked = validateIcalFeedUrl(patch.feedUrl);
    if (!checked.ok || !checked.normalizedUrl) {
      throw new Error(checked.error ?? "Невалідний URL iCal-календаря");
    }
    normalizedUrl = checked.normalizedUrl;
  }
  setState((s) => {
    const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);
    const ts = now();
    return patchListing(s, listingId, (l) => ({
      ...l,
      icalFeeds: (l.icalFeeds ?? []).map((f) =>
        f.id === feedId
          ? {
              ...f,
              ...(normalizedUrl !== undefined ? { feedUrl: normalizedUrl } : {}),
              ...(patch.label !== undefined ? { label: patch.label.trim() || f.label } : {}),
              ...(patch.sourcePlatform !== undefined ? { sourcePlatform: patch.sourcePlatform } : {}),
              ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
              updatedAt: ts,
            }
          : f,
      ),
      updatedAt: ts,
    }));
  });
}

export function deleteListingIcalFeed(listingId: string, feedId: string): void {
  assertCommercialWriteAllowed();
  setState((s) => {
    const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
    if (!target) throw new Error("Об'єкт не знайдено");
    assertCanManageListing(s, target);
    const ts = now();
    return patchListing(s, listingId, (l) => ({
      ...l,
      icalFeeds: (l.icalFeeds ?? []).filter((f) => f.id !== feedId),
      icalBlocks: (l.icalBlocks ?? []).filter((b) => b.feedId !== feedId),
      updatedAt: ts,
    }));
  });
}

export function applyListingIcalSyncResult(
  listingId: string,
  feedId: string,
  result:
    | { ok: true; blocks: IcalCalendarBlock[]; syncedAt?: string }
    | { ok: false; error: string; syncedAt?: string },
): void {
  const ts = result.syncedAt ?? now();
  setState((s) => {
    const target = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
    if (!target) return s;
    return patchListing(s, listingId, (l) => {
      const otherBlocks = (l.icalBlocks ?? []).filter((b) => b.feedId !== feedId);
      const nextBlocks = result.ok ? [...otherBlocks, ...result.blocks] : (l.icalBlocks ?? []);
      return {
        ...l,
        icalBlocks: nextBlocks,
        icalFeeds: (l.icalFeeds ?? []).map((f) =>
          f.id === feedId
            ? {
                ...f,
                lastSyncedAt: ts,
                lastSyncStatus: result.ok ? "ok" : "error",
                lastSyncError: result.ok ? "" : result.error,
                eventsCount: result.ok ? result.blocks.length : f.eventsCount,
                updatedAt: ts,
              }
            : f,
        ),
        updatedAt: ts,
      };
    });
  });
}

/**
 * Syncs an external iCal feed via `/api/ical/sync` (or directly parses `rawIcsText` when provided).
 * Replaces blocks for that feed cleanly without duplicates and records last sync timestamp / errors.
 */
export async function syncListingIcalFeed(
  listingId: string,
  feedId: string,
  opts?: { rawIcsText?: string; accessToken?: string },
): Promise<{ ok: boolean; eventsCount: number; error?: string }> {
  assertCommercialWriteAllowed();
  const s = getState();
  const listing = s.listings.find((l) => l.id === listingId && !isListingDeleted(l));
  if (!listing) throw new Error("Об'єкт не знайдено");
  assertCanManageListing(s, listing);
  const feed = (listing.icalFeeds ?? []).find((f) => f.id === feedId);
  if (!feed) throw new Error("Зовнішній календар не знайдено");

  const syncedAt = now();
  if (typeof opts?.rawIcsText === "string") {
    try {
      if (!/BEGIN:VCALENDAR/i.test(opts.rawIcsText)) {
        throw new Error("Некоректний формат iCal (відсутній BEGIN:VCALENDAR).");
      }
      const events = parseIcsEvents(opts.rawIcsText);
      const blocks = buildBlocksFromIcsEvents(
        listingId,
        feedId,
        feed.sourcePlatform,
        events,
        syncedAt,
      );
      applyListingIcalSyncResult(listingId, feedId, { ok: true, blocks, syncedAt });
      return { ok: true, eventsCount: blocks.length };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Помилка імпорту iCal";
      applyListingIcalSyncResult(listingId, feedId, { ok: false, error: msg, syncedAt });
      return { ok: false, eventsCount: 0, error: msg };
    }
  }

  try {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (opts?.accessToken) {
      headers["authorization"] = `Bearer ${opts.accessToken}`;
    }
    const res = await fetch("/api/ical/sync", {
      method: "POST",
      headers,
      body: JSON.stringify({
        listingId,
        feedId,
        feedUrl: feed.feedUrl,
        sourcePlatform: feed.sourcePlatform,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      blocks?: IcalCalendarBlock[];
      eventsCount?: number;
      syncedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      const msg = data.error || `Помилка синхронізації (HTTP ${res.status})`;
      applyListingIcalSyncResult(listingId, feedId, { ok: false, error: msg, syncedAt });
      return { ok: false, eventsCount: 0, error: msg };
    }
    const blocks = Array.isArray(data.blocks) ? data.blocks : [];
    applyListingIcalSyncResult(listingId, feedId, {
      ok: true,
      blocks,
      syncedAt: data.syncedAt ?? syncedAt,
    });
    return { ok: true, eventsCount: blocks.length };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Не вдалося виконати запит синхронізації";
    applyListingIcalSyncResult(listingId, feedId, { ok: false, error: msg, syncedAt });
    return { ok: false, eventsCount: 0, error: msg };
  }
}

/**
 * Admin rejects a host's pending commission payment claim (e.g. funds not received or wrong reference)
 * and notifies the host with the reason so they can submit a corrected transfer.
 */
export function rejectCommissionSettlementClaim(claimId: string, reason: string): void {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new Error("Вкажіть причину відхилення (мін. 3 символи).");
  }
  const snap = getState();
  const claim = getCommissionSettlementClaims(snap).find((c) => c.id === claimId);
  if (!claim) throw new Error("Заявку на підтвердження оплати не знайдено.");
  if (claim.status !== "pending_review") {
    throw new Error("Цю заявку вже оброблено.");
  }

  const hasLegacyTicket = snap.tickets.some((t) => t.id === claimId);
  let nextPatch:
    | Partial<{ status: Ticket["status"]; messages: Ticket["messages"]; updatedAt: string }>
    | undefined;
  let auditEntry: AuditEntry | undefined;
  let reviewedAt = "";
  let reviewedBy = "Адміністратор";

  setState((s) => {
    const ts = now();
    reviewedAt = ts;
    const actor = currentUser(s)?.name ?? "Адміністратор";
    reviewedBy = actor;
    const reviewMsg = {
      from: "support" as const,
      text: `${SETTLEMENT_REVIEW_PREFIX}${JSON.stringify({
        status: "rejected",
        rejectionReason: cleanReason,
        reviewedBy: actor,
        reviewedAt: ts,
      })}`,
      at: ts,
    };
    const nextClaims = (s.settlementClaims ?? []).map((cl) =>
      cl.id === claimId
        ? {
            ...cl,
            status: "rejected" as const,
            rejectionReason: cleanReason,
            reviewedBy: actor,
            reviewedAt: ts,
          }
        : cl,
    );
    const nextTickets = s.tickets.map((t) => {
      if (t.id !== claimId) return t;
      const messages = [...t.messages, reviewMsg];
      nextPatch = { status: "resolved", messages, updatedAt: ts };
      return { ...t, status: "resolved" as const, messages, updatedAt: ts };
    });
    const nextState: AppState = { ...s, settlementClaims: nextClaims, tickets: nextTickets };
    auditEntry = makeAuditEntry(
      nextState,
      `Відхилено заявку на оплату комісії (${claim.bookingId})`,
      `${claim.reference} · ${cleanReason}`,
    );
    return audit(nextState, auditEntry.action, auditEntry.target, "success", auditEntry);
  });

  if (canWriteSupabase()) {
    const hasDedicatedRow = (snap.settlementClaims ?? []).some((c) => c.id === claimId);
    if (hasDedicatedRow && isDedicatedSettlementClaimsTableAvailable()) {
      void persistSettlementClaimDecision(
        claimId,
        { status: "rejected", reviewedBy, reviewedAt, rejectionReason: cleanReason },
        auditEntry,
        authSession.uid ?? undefined,
      ).catch((err) => {
        reportAsyncError(err, "Не вдалося відхилити заявку");
        void refreshFromSupabase();
      });
    }
    if (hasLegacyTicket && nextPatch) {
      void persistTicketPatch(
        claimId,
        nextPatch,
        hasDedicatedRow ? undefined : auditEntry,
        authSession.uid ?? undefined,
      ).catch((err) => {
        reportAsyncError(err, "Не вдалося відхилити заявку");
        void refreshFromSupabase();
      });
    }
  }

  const host = getState().users.find(
    (u) => u.id === claim.hostId || (claim.hostUid && u.uid === claim.hostUid),
  );
  void emitCommercialNotification({
    userId: claim.hostId,
    userUid: claim.hostUid ?? claim.hostId,
    role: "host",
    event: "commission_claim_rejected",
    title: `Оплату комісії не підтверджено (${claim.bookingId})`,
    body: `Адміністратор відхилив заявку за референсом ${claim.reference}: ${cleanReason}. Перевірте дані переказу та надішліть підтвердження повторно.`,
    emailTo: host?.email,
    link: "/host/commissions",
    bookingId: claim.bookingId,
  });
}

/** Admin manually adjusts an erroneous commission accrual with mandatory reason & immutable change history. */
export function adjustCommissionEntry(
  entryId: string,
  newAmount: number,
  reason: string,
): void {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  const cleanAmount = Math.round(Number(newAmount));
  if (!Number.isFinite(cleanAmount) || cleanAmount < 0) {
    throw new Error("Нова сума комісії не може бути від'ємною.");
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new Error("Для коригування комісії обов'язково вкажіть причину (щонайменше 5 символів).");
  }

  let updatedEntry: CommissionEntry | undefined;
  let oldAmount = 0;

  setState((s) => {
    const entry = (s.commissionEntries ?? []).find((c) => c.id === entryId);
    if (!entry) throw new Error("Запис комісії не знайдено.");
    if (cleanAmount > 0 && cleanAmount < entry.paidAmount) {
      throw new Error(
        `Нова сума комісії (${cleanAmount} ${entry.currency}) не може бути меншою за вже підтверджену оплату (${entry.paidAmount} ${entry.currency}).`,
      );
    }
    oldAmount = entry.commissionAmount;
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const todayIso = ts.slice(0, 10);
    // Financial safety: NEVER mark an entry "paid" without confirmed paidAmount > 0
    const nextStatus: CommissionEntry["status"] =
      cleanAmount === 0
        ? "waived"
        : entry.paidAmount > 0 && entry.paidAmount >= cleanAmount
          ? "paid"
          : entry.dueAt < todayIso
            ? "overdue"
            : entry.paidAmount > 0
              ? "partial"
              : "unpaid";

    const adjustmentRecord: CommissionAdjustmentRecord = {
      id: uid("cadj"),
      previousAmount: oldAmount,
      newAmount: cleanAmount,
      reason: cleanReason,
      adjustedBy: actor,
      ...(authSession.uid ? { adjustedByUid: authSession.uid } : {}),
      adjustedAt: ts,
    };

    updatedEntry = {
      ...entry,
      commissionAmount: cleanAmount,
      status: nextStatus,
      adjustmentReason: cleanReason,
      adjustedBy: actor,
      adjustedAt: ts,
      adjustmentHistory: [adjustmentRecord, ...(entry.adjustmentHistory ?? [])],
      updatedAt: ts,
    };

    const nextState: AppState = {
      ...s,
      commissionEntries: (s.commissionEntries ?? []).map((c) =>
        c.id === entryId ? updatedEntry! : c,
      ),
    };
    const auditRec = makeAuditEntry(
      nextState,
      `Скориговано комісію: ${oldAmount} -> ${cleanAmount} ${entry.currency}`,
      `${entry.bookingId} (${cleanReason})`,
    );
    return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
  });

  if (canWriteSupabase() && updatedEntry) {
    void persistAdjustCommissionEntry(entryId, cleanAmount, cleanReason).catch((err) => {
      reportAsyncError(err, "Не вдалося зберегти коригування комісії");
      void refreshFromSupabase();
    });
  }

  if (updatedEntry) {
    const entrySnap = updatedEntry;
    const host = getState().users.find(
      (u) => u.id === entrySnap.hostId || u.uid === entrySnap.hostUid,
    );
    void emitCommercialNotification({
      userId: entrySnap.hostId,
      userUid: entrySnap.hostUid ?? entrySnap.hostId,
      role: "host",
      event: "commission_adjusted",
      title: `Комісію скориговано (${entrySnap.bookingId})`,
      body: `Адміністратор змінив суму комісії з ${oldAmount} на ${cleanAmount} ${entrySnap.currency}. Причина: ${cleanReason}.`,
      emailTo: host?.email,
      link: "/host/commissions",
      bookingId: entrySnap.bookingId,
    });
  }
}

/**
 * Admin sets or resets an individual commission percentage for a specific host.
 * Applies ONLY to future bookings — existing bookings keep their locked rate.
 */
export function setHostCommissionOverride(
  hostId: string,
  pct: number | null,
  reason = "",
): void {
  assertCommercialWriteAllowed({ adminOnly: true, permission: "commissionsFinance" });
  if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 50)) {
    throw new Error("Індивідуальна комісія власника повинна бути від 0% до 50%.");
  }
  const normalized = pct === null ? null : Math.round(pct * 100) / 100;
  let rateChange: CommissionRateChange | undefined;
  let resolvedHostId = hostId;

  setState((s) => {
    const host = s.users.find((u) => u.id === hostId || u.uid === hostId);
    if (!host) throw new Error("Власника не знайдено.");
    if (
      (host.role === "admin" || isProtectedPrimaryAdminTarget(host)) &&
      !isCurrentUserPrimaryAdmin(s, authSession)
    ) {
      throw new Error("Лише головний адміністратор може змінювати налаштування іншого адміністратора.");
    }
    resolvedHostId = host.id;
    const actor = currentUser(s)?.name ?? "Адміністратор";
    const ts = now();
    const oldVal = typeof host.commissionOverridePct === "number" ? host.commissionOverridePct : null;

    rateChange = {
      id: uid("crh"),
      scope: "host",
      targetId: host.id,
      targetLabel: `Власник: ${host.name}`,
      oldPct: oldVal,
      newPct: normalized,
      reason:
        reason.trim() ||
        (normalized === null
          ? "Скинуто індивідуальну комісію власника (лише майбутні бронювання)"
          : `Встановлено індивідуальну комісію ${normalized}% (лише майбутні бронювання)`),
      changedBy: actor,
      ...(authSession.uid ? { changedByUid: authSession.uid } : {}),
      changedAt: ts,
    };

    const nextState: AppState = {
      ...s,
      users: s.users.map((u) =>
        u.id === host.id ? { ...u, commissionOverridePct: normalized } : u,
      ),
      commissionRateHistory: [rateChange, ...(s.commissionRateHistory ?? [])],
    };
    const auditRec = makeAuditEntry(
      nextState,
      normalized === null
        ? "Скинуто індивідуальну комісію власника"
        : `Індивідуальна комісія власника: ${normalized}%`,
      host.name,
    );
    return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
  });

  if (canWriteSupabase()) {
    void persistSetHostCommissionOverride(resolvedHostId, normalized, reason.trim()).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити індивідуальну комісію власника");
      void refreshFromSupabase();
    });
  }
}

/**
 * Admin restricts or restores NEW bookings for a host (e.g. overdue commission debt).
 * CRITICAL: Never cancels or modifies already confirmed bookings!
 */
export function setHostBookingRestriction(
  hostId: string,
  restricted: boolean,
  reason = "",
): void {
  assertCommercialWriteAllowed({
    adminOnly: true,
    permission: ["usersListings", "commissionsFinance"],
  });
  const cleanReason =
    reason.trim() ||
    (restricted
      ? "Обмеження нових бронювань через прострочену заборгованість по комісії ROVVELA"
      : "");
  let targetHost: User | undefined;

  setState((s) => {
    const host = s.users.find((u) => u.id === hostId || u.uid === hostId);
    if (!host) throw new Error("Власника не знайдено.");
    if (isProtectedPrimaryAdminTarget(host)) {
      throw new Error("Неможливо обмежувати головного адміністратора.");
    }
    if (host.role === "admin" && !isCurrentUserPrimaryAdmin(s, authSession)) {
      throw new Error("Лише головний адміністратор може обмежувати іншого адміністратора.");
    }
    targetHost = host;
    const ts = now();
    const nextUsers = s.users.map((u) => {
      if (u.id !== host.id) return u;
      const copy: User = { ...u, newBookingsRestricted: restricted };
      if (restricted) {
        copy.restrictionReason = cleanReason;
        copy.restrictedAt = ts;
      } else {
        delete copy.restrictionReason;
        delete copy.restrictedAt;
      }
      return copy;
    });

    const nextState: AppState = { ...s, users: nextUsers };
    const auditRec = makeAuditEntry(
      nextState,
      restricted
        ? "Обмежено прийом нових бронювань власника"
        : "Знято обмеження нових бронювань власника",
      `${host.name}${cleanReason ? ` — ${cleanReason}` : ""}`,
    );
    return audit(nextState, auditRec.action, auditRec.target, "success", auditRec);
  });

  if (canWriteSupabase() && targetHost) {
    void persistSetHostBookingRestriction(targetHost.id, restricted, cleanReason).catch((err) => {
      reportAsyncError(err, "Не вдалося оновити обмеження власника");
      void refreshFromSupabase();
    });
  }

  if (targetHost) {
    const hostSnap = targetHost;
    void emitCommercialNotification({
      userId: hostSnap.id,
      userUid: hostSnap.uid ?? hostSnap.id,
      role: "host",
      event: restricted ? "host_bookings_restricted" : "host_bookings_restored",
      title: restricted
        ? "Прийом нових бронювань тимчасово обмежено"
        : "Прийом нових бронювань відновлено",
      body: restricted
        ? `${cleanReason}. Уже підтверджені бронювання гостей залишаються чинними.`
        : "Обмеження на прийом нових бронювань знято. Дякуємо за врегулювання розрахунків.",
      emailTo: hostSnap.email,
      link: "/host/commissions",
    });
  }
}

/**
 * Scheduled / manual automation cycle (Instant Booking & Automatic Stay Completion):
 *
 * Strictly separated, guarded operations:
 *   Operation A: Auto-complete ended stays whose check-out date + check-out time (timezone-aware)
 *                has passed and which have NO open dispute/issue/no-show/cancellation.
 *                Automatically moves them into History and sends deduplicated completion notices
 *                to BOTH traveler and owner.
 *   Operation B: Guarded ROVVELA commission accrual for completed stays (once per booking, strictly
 *                skipped if open dispute/issue/no-show/cancelled/demo/test/already accrued;
 *                commission notification goes to OWNER ONLY).
 *   Operation C: Upcoming check-in reminders (1 day before check-in).
 *   Operation D: Commission due-date reminders, overdue status updates, and restricting NEW bookings
 *                for hosts with prolonged overdue commission debt.
 *
 * Accepts either an ISO date string ("YYYY-MM-DD"), an ISO timestamp ("YYYY-MM-DDTHH:mm:ssZ"), or a Date.
 * Idempotent and resilient to retries / missed runs.
 */
export function runStayAndCommissionAutomation(referenceNowOrDate?: string | Date): {
  autoCompletedStays: number;
  commissionsAccrued: number;
  skippedDisputed: number;
  skippedUnverified: number;
  checkInReminders: number;
  stayConfirmationRequested: number;
  stayConfirmationReminders: number;
  escalatedToReview: number;
  markedOverdue: number;
  commissionReminders: number;
  overdueNotices: number;
  overdueWarnings: number;
  hostsRestricted: number;
  hostsRestored: number;
} {
  let refDate: string;
  let refNow: Date | string;
  if (referenceNowOrDate instanceof Date) {
    refNow = referenceNowOrDate;
    refDate = toISODate(referenceNowOrDate);
  } else if (typeof referenceNowOrDate === "string" && referenceNowOrDate.trim()) {
    const trimmed = referenceNowOrDate.trim();
    if (isValidISODate(trimmed)) {
      refDate = trimmed;
      refNow = `${trimmed}T23:59:59.999Z`;
    } else if (Number.isFinite(Date.parse(trimmed))) {
      refNow = new Date(Date.parse(trimmed));
      refDate = refNow.toISOString().slice(0, 10);
    } else {
      refNow = new Date();
      refDate = toISODate(refNow);
    }
  } else {
    refNow = new Date();
    refDate = toISODate(refNow);
  }
  const ts = now();

  const summary = {
    autoCompletedStays: 0,
    commissionsAccrued: 0,
    skippedDisputed: 0,
    skippedUnverified: 0,
    checkInReminders: 0,
    stayConfirmationRequested: 0,
    stayConfirmationReminders: 0,
    escalatedToReview: 0,
    markedOverdue: 0,
    commissionReminders: 0,
    overdueNotices: 0,
    overdueWarnings: 0,
    hostsRestricted: 0,
    hostsRestored: 0,
  };

  const pendingNotifications: {
    userId: string;
    userUid: string;
    role: Role;
    event: string;
    title: string;
    body: string;
    emailTo?: string;
    link: string;
    bookingId?: string;
    dedupeKey?: string;
  }[] = [];
  const pendingAuditEntries: AuditEntry[] = [];
  const autoRestrictionChanges: Array<{ hostId: string; restricted: boolean; reason: string }> = [];

  setState((s) => {
    const stages = getCommissionDelinquencyStages(s.settings.overdueRestrictionDays ?? 14);
    const { restrictDays, stage2WarningDay, stage3FinalWarningDay } = stages;
    const existingNotifs = s.notifications ?? [];
    const hasEventForBooking = (role: Role, event: string, bookingId: string, dedupeKey?: string) =>
      existingNotifs.some(
        (n) =>
          (dedupeKey && n.dedupeKey === dedupeKey && n.role === role) ||
          (n.role === role && n.event === event && n.bookingId === bookingId),
      ) ||
      pendingNotifications.some(
        (n) =>
          (dedupeKey && n.dedupeKey === dedupeKey && n.role === role) ||
          (n.role === role && n.event === event && n.bookingId === bookingId),
      );

    const recordSystemAudit = (action: string, target: string) => {
      pendingAuditEntries.push({
        id: uid("au"),
        at: ts,
        actor: "Автоматизація ROVVELA",
        ...(authSession.uid ? { actorUid: authSession.uid } : {}),
        action,
        target,
        result: "success",
      });
    };

    const listingTitleOf = (id: string) => s.listings.find((l) => l.id === id)?.title ?? "Об'єкт";
    const userOf = (id: string, uId?: string) =>
      s.users.find((u) => u.id === id || (uId && u.uid === uId));

    const tomorrowIso = addDays(refDate, 1);

    // =========================================================================
    // Operation A: Automatic Stay Completion (and upcoming check-in reminders)
    // =========================================================================
    const afterCompletionBookings = s.bookings.map((b) => {
      if (b.isTest) return b;
      const title = listingTitleOf(b.listingId);
      const traveler = userOf(b.travelerId, b.travelerUid);
      const host = userOf(b.hostId, b.hostUid);

      // C) Upcoming stay reminder 1 day before check-in
      if (b.status === "confirmed" && b.from === tomorrowIso) {
        if (
          !hasEventForBooking(
            "traveler",
            "checkin_reminder",
            b.id,
            `checkin_reminder:traveler:${b.id}`,
          )
        ) {
          summary.checkInReminders += 1;
          pendingNotifications.push({
            userId: b.travelerId,
            userUid: b.travelerUid ?? b.travelerId,
            role: "traveler",
            event: "checkin_reminder",
            title: `Нагадування про заїзд (${b.id})`,
            body: `Ваш заїзд у «${title}» заплановано на ${b.from}. Оплата проживання (${b.total} ${b.currency ?? "UAH"}) здійснюється безпосередньо власнику.`,
            ...(traveler?.email ? { emailTo: traveler.email } : {}),
            link: buildBookingDeepLink("traveler", b.id),
            bookingId: b.id,
            dedupeKey: `checkin_reminder:traveler:${b.id}`,
          });
        }
        if (
          !hasEventForBooking("host", "checkin_reminder", b.id, `checkin_reminder:host:${b.id}`)
        ) {
          pendingNotifications.push({
            userId: b.hostId,
            userUid: b.hostUid ?? b.hostId,
            role: "host",
            event: "checkin_reminder",
            title: `Найближчий заїзд гостя (${b.id})`,
            body: `Гість заїжджає в «${title}» ${b.from}. Бронювання завершиться автоматично після часу виїзду (${b.to}, ${b.checkOutTime ?? "12:00"}).`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", b.id),
            bookingId: b.id,
            dedupeKey: `checkin_reminder:host:${b.id}`,
          });
        }
      }

      // A) Auto-complete stays after check-out date + check-out time in listing timezone
      //    Never auto-completes cancelled, rejected, no_show, needs_review, or disputed bookings.
      if (
        (b.status === "confirmed" ||
          b.status === "checked_in" ||
          b.status === "awaiting_stay_confirmation") &&
        hasCheckoutTimePassed(b, refNow)
      ) {
        if (hasOpenBookingIssueOrDispute(b)) {
          summary.skippedDisputed += 1;
          return b;
        }

        summary.autoCompletedStays += 1;
        if (
          !hasEventForBooking(
            "traveler",
            "booking_completed",
            b.id,
            `booking_completed:traveler:${b.id}`,
          )
        ) {
          pendingNotifications.push({
            userId: b.travelerId,
            userUid: b.travelerUid ?? b.travelerId,
            role: "traveler",
            event: "booking_completed",
            title: `Проживання ${b.id} завершено`,
            body: `Ваше проживання в «${title}» (${b.from} — ${b.to}) автоматично завершено та перенесено в історію. Дякуємо за подорож з ROVVELA — ви можете залишити відгук.`,
            ...(traveler?.email ? { emailTo: traveler.email } : {}),
            link: buildBookingDeepLink("traveler", b.id),
            bookingId: b.id,
            dedupeKey: `booking_completed:traveler:${b.id}`,
          });
        }
        if (
          !hasEventForBooking("host", "booking_completed", b.id, `booking_completed:host:${b.id}`)
        ) {
          pendingNotifications.push({
            userId: b.hostId,
            userUid: b.hostUid ?? b.hostId,
            role: "host",
            event: "booking_completed",
            title: `Проживання ${b.id} завершено`,
            body: `Бронювання «${title}» (${b.from} — ${b.to}) автоматично завершено після часу виїзду та перенесено в історію.`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", b.id),
            bookingId: b.id,
            dedupeKey: `booking_completed:host:${b.id}`,
          });
        }

        return {
          ...b,
          status: "completed" as BookingStatus,
          completedAt: b.completedAt ?? ts,
          autoCompletedAt: b.autoCompletedAt ?? ts,
          lifecycleEvents: appendBookingEvent(
            b.lifecycleEvents,
            {
              type: "stay_auto_completed",
              actorRole: "system",
              actorName: "ROVVELA",
              note: `Проживання автоматично завершено після часу виїзду (${b.to} ${b.checkOutTime ?? "12:00"})`,
            },
            ts,
          ),
        };
      }

      return b;
    });

    // =========================================================================
    // Operation B (Separate & Guarded): Commission accrual ONLY for VERIFIED completed stays
    // =========================================================================
    let stateAfterCommission: AppState = {
      ...s,
      bookings: afterCompletionBookings,
    };

    const finalBookings = stateAfterCommission.bookings.map((b) => {
      if (b.isTest || b.status !== "completed" || hasOpenBookingIssueOrDispute(b)) {
        return b;
      }
      if (b.commissionEligible === false) {
        return b;
      }
      const alreadyHasCommission = (stateAfterCommission.commissionEntries ?? []).some(
        (c) => c.bookingId === b.id,
      );
      if (alreadyHasCommission) {
        return b;
      }
      if (!isBookingVerifiedForCommission(b)) {
        summary.skippedUnverified += 1;
        return b;
      }
      const accrued = accrueCommissionInState(stateAfterCommission, b, refNow);
      stateAfterCommission = accrued.nextState;
      if (accrued.createdEntry) {
        const entry = accrued.createdEntry;
        summary.commissionsAccrued += 1;
        const title = listingTitleOf(b.listingId);
        const host = userOf(b.hostId, b.hostUid);
        if (
          !hasEventForBooking(
            "host",
            "commission_accrued",
            b.id,
            `commission_accrued:host:${b.id}`,
          )
        ) {
          pendingNotifications.push({
            userId: b.hostId,
            userUid: b.hostUid ?? b.hostId,
            role: "host",
            event: "commission_accrued",
            title: `Нараховано комісію за ${b.id}`,
            body: `Проживання в «${title}» завершено. Нараховано комісію ROVVELA ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%). Перейдіть у розділ «Взаєморозрахунки» (сплатити до ${entry.dueAt}).`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", b.id, "commissions"),
            bookingId: b.id,
            dedupeKey: `commission_accrued:host:${b.id}`,
          });
        }
        return {
          ...b,
          lifecycleEvents: appendBookingEvent(
            b.lifecycleEvents,
            {
              type: "commission_accrued",
              actorRole: "system",
              actorName: "ROVVELA",
              note: `Нараховано комісію ${entry.commissionAmount} ${entry.currency} (${entry.commissionPct}%)`,
            },
            ts,
          ),
        };
      }
      return b;
    });

    // =========================================================================
    // Operation D: Sequential Commission Delinquency Reminders, Auto-Restriction & Auto-Lift
    // Financial safety invariant: NEVER writes off debt, NEVER mutates amounts,
    // and NEVER marks any commission paid without a confirmed payment.
    // =========================================================================
    const hostsToRestrict = new Map<string, { totalOverdue: number; triggerBookingId: string; currency: string }>();
    const reminderCutoff = addDays(refDate, 3);
    const restrictionCutoff = addDays(refDate, -restrictDays);

    const nextEntries = (stateAfterCommission.commissionEntries ?? []).map((entry) => {
      if (entry.isTest) return entry;
      const remaining = Math.max(0, entry.commissionAmount - entry.paidAmount);
      if (
        remaining <= 0 ||
        entry.status === "paid" ||
        entry.status === "waived" ||
        entry.status === "cancelled"
      ) {
        return entry;
      }
      const host = userOf(entry.hostId, entry.hostUid);
      const hostLabel = host?.name ?? entry.hostId;
      const dueDay = entry.dueAt.slice(0, 10);
      let nextStatus = entry.status;
      let remindersSentNow = 0;

      if (dueDay < refDate) {
        const daysOverdue = Math.max(1, diffIsoDays(dueDay, refDate));
        const restrictionDate = addDays(dueDay, restrictDays);
        const daysLeftBeforeRestriction = Math.max(0, restrictDays - daysOverdue);

        if (entry.status !== "overdue") {
          nextStatus = "overdue";
          summary.markedOverdue += 1;
          recordSystemAudit(
            "Комісію переведено в статус «Прострочено»",
            `${hostLabel} · ${entry.bookingId} (${remaining} ${entry.currency}, строк ${dueDay})`,
          );
        }

        // Stage 1: Initial overdue notice (Day 1+ past due date)
        if (
          !hasEventForBooking(
            "host",
            "commission_overdue",
            entry.bookingId,
            `commission_overdue:host:${entry.bookingId}`,
          )
        ) {
          summary.overdueNotices += 1;
          remindersSentNow += 1;
          pendingNotifications.push({
            userId: entry.hostId,
            userUid: entry.hostUid ?? entry.hostId,
            role: "host",
            event: "commission_overdue",
            title: `Прострочено сплату комісії (${entry.bookingId})`,
            body: `Комісія ${remaining} ${entry.currency} за бронювання ${entry.bookingId} прострочена (строк сплати: ${dueDay}). Сплатіть заборгованість до ${restrictionDate}, інакше прийом нових бронювань буде автоматично обмежено.`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", entry.bookingId, "commissions"),
            bookingId: entry.bookingId,
            dedupeKey: `commission_overdue:host:${entry.bookingId}`,
          });
          recordSystemAudit(
            "Надіслано нагадування про прострочену комісію (етап 1)",
            `${hostLabel} · ${entry.bookingId} (${remaining} ${entry.currency}, обмеження з ${restrictionDate})`,
          );
        }

        // Stage 2: Mid-grace repeated warning before restriction
        if (
          stage2WarningDay !== null &&
          daysOverdue >= stage2WarningDay &&
          daysOverdue < restrictDays &&
          !hasEventForBooking(
            "host",
            "commission_overdue_warning",
            entry.bookingId,
            `commission_overdue_warning:host:${entry.bookingId}`,
          )
        ) {
          summary.overdueWarnings += 1;
          remindersSentNow += 1;
          pendingNotifications.push({
            userId: entry.hostId,
            userUid: entry.hostUid ?? entry.hostId,
            role: "host",
            event: "commission_overdue_warning",
            title: `Повторне попередження про заборгованість (${entry.bookingId})`,
            body: `Заборгованість по комісії ${remaining} ${entry.currency} прострочена вже ${daysOverdue} дн. До автоматичного обмеження нових бронювань залишилось ${daysLeftBeforeRestriction} дн. (до ${restrictionDate}).`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", entry.bookingId, "commissions"),
            bookingId: entry.bookingId,
            dedupeKey: `commission_overdue_warning:host:${entry.bookingId}`,
          });
          recordSystemAudit(
            "Надіслано повторне попередження щодо заборгованості (етап 2)",
            `${hostLabel} · ${entry.bookingId} (${remaining} ${entry.currency}, до обмеження ${daysLeftBeforeRestriction} дн.)`,
          );
        }

        // Stage 3: Final pre-restriction warning (1 day before restriction)
        if (
          stage3FinalWarningDay !== null &&
          daysOverdue >= stage3FinalWarningDay &&
          daysOverdue < restrictDays &&
          !hasEventForBooking(
            "host",
            "commission_overdue_final_warning",
            entry.bookingId,
            `commission_overdue_final_warning:host:${entry.bookingId}`,
          )
        ) {
          summary.overdueWarnings += 1;
          remindersSentNow += 1;
          pendingNotifications.push({
            userId: entry.hostId,
            userUid: entry.hostUid ?? entry.hostId,
            role: "host",
            event: "commission_overdue_final_warning",
            title: `Останнє попередження перед обмеженням акаунта (${entry.bookingId})`,
            body: `Залишився 1 день до автоматичного обмеження нових бронювань (${restrictionDate}). Погасіть заборгованість ${remaining} ${entry.currency} за бронювання ${entry.bookingId} та підтвердьте переказ у розділі «Взаєморозрахунки».`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", entry.bookingId, "commissions"),
            bookingId: entry.bookingId,
            dedupeKey: `commission_overdue_final_warning:host:${entry.bookingId}`,
          });
          recordSystemAudit(
            "Надіслано фінальне попередження перед обмеженням акаунта (етап 3)",
            `${hostLabel} · ${entry.bookingId} (${remaining} ${entry.currency}, обмеження ${restrictionDate})`,
          );
        }

        // Stage 4: Prolonged overdue past grace period -> mark host for automatic restriction
        if (dueDay <= restrictionCutoff) {
          const prev = hostsToRestrict.get(entry.hostId);
          hostsToRestrict.set(entry.hostId, {
            totalOverdue: (prev?.totalOverdue ?? 0) + remaining,
            triggerBookingId: prev?.triggerBookingId ?? entry.bookingId,
            currency: entry.currency,
          });
        }
      } else if (dueDay <= reminderCutoff) {
        if (
          !hasEventForBooking(
            "host",
            "commission_due_reminder",
            entry.bookingId,
            `commission_due_reminder:host:${entry.bookingId}`,
          )
        ) {
          summary.commissionReminders += 1;
          remindersSentNow += 1;
          pendingNotifications.push({
            userId: entry.hostId,
            userUid: entry.hostUid ?? entry.hostId,
            role: "host",
            event: "commission_due_reminder",
            title:
              dueDay === refDate
                ? `Сьогодні строк сплати комісії (${entry.bookingId})`
                : `Нагадування про сплату комісії (${entry.bookingId})`,
            body: `До сплати залишилось ${remaining} ${entry.currency} за бронювання ${entry.bookingId}. Кінцевий строк: ${dueDay}.`,
            ...(host?.email ? { emailTo: host.email } : {}),
            link: buildBookingDeepLink("host", entry.bookingId, "commissions"),
            bookingId: entry.bookingId,
            dedupeKey: `commission_due_reminder:host:${entry.bookingId}`,
          });
          recordSystemAudit(
            "Надіслано нагадування про строк сплати комісії",
            `${hostLabel} · ${entry.bookingId} (${remaining} ${entry.currency}, до ${dueDay})`,
          );
        }
      }

      if (nextStatus !== entry.status || remindersSentNow > 0) {
        return {
          ...entry,
          status: nextStatus,
          ...(remindersSentNow > 0
            ? {
                remindersCount: (entry.remindersCount ?? 0) + remindersSentNow,
                lastReminderAt: ts,
              }
            : {}),
          updatedAt: ts,
        };
      }
      return entry;
    });

    // Restrict NEW bookings for hosts with prolonged overdue commission (never cancels existing bookings!)
    // AND automatically lift commission restriction if all overdue debt has been settled.
    const nextUsers = s.users.map((u) => {
      const restrictionInfo = hostsToRestrict.get(u.id);
      if (restrictionInfo && !u.newBookingsRestricted) {
        summary.hostsRestricted += 1;
        const reason = `Автоматичне обмеження через прострочення комісії понад ${restrictDays} дн.`;
        pendingNotifications.push({
          userId: u.id,
          userUid: u.uid ?? u.id,
          role: "host",
          event: "host_bookings_restricted",
          title: "Прийом нових бронювань обмежено через прострочення комісії",
          body: `Через прострочення сплати комісії ROVVELA (${restrictionInfo.totalOverdue} ${restrictionInfo.currency}, понад ${restrictDays} дн.) прийом нових бронювань тимчасово обмежено. Уже підтверджені бронювання залишаються чинними. Після підтвердження оплати обмеження знімуться автоматично.`,
          ...(u.email ? { emailTo: u.email } : {}),
          link: "/host/commissions",
          bookingId: restrictionInfo.triggerBookingId,
          dedupeKey: `host_bookings_restricted:host:${u.id}:${restrictionInfo.triggerBookingId}`,
        });
        recordSystemAudit(
          "Автоматично обмежено прийом нових бронювань через прострочену комісію",
          `${u.name} — борг ${restrictionInfo.totalOverdue} ${restrictionInfo.currency} (понад ${restrictDays} дн.)`,
        );
        autoRestrictionChanges.push({ hostId: u.id, restricted: true, reason });
        return {
          ...u,
          newBookingsRestricted: true,
          restrictionReason: reason,
          restrictedAt: ts,
        };
      }

      if (
        !restrictionInfo &&
        isCommissionRelatedRestriction(u) &&
        !hasOpenOverdueCommissionDebt(nextEntries, u.id, u.uid, refDate)
      ) {
        summary.hostsRestored += 1;
        const reason = "Автоматичне зняття обмеження: прострочену заборгованість по комісії погашено";
        pendingNotifications.push({
          userId: u.id,
          userUid: u.uid ?? u.id,
          role: "host",
          event: "host_bookings_restored",
          title: "Прийом нових бронювань автоматично відновлено",
          body: "Прострочену заборгованість по комісії ROVVELA погашено — обмеження на прийом нових бронювань знято автоматично.",
          ...(u.email ? { emailTo: u.email } : {}),
          link: "/host/commissions",
          dedupeKey: `host_bookings_restored:host:${u.id}:${refDate}`,
        });
        recordSystemAudit(
          "Автоматично знято обмеження нових бронювань (заборгованість погашено)",
          u.name,
        );
        autoRestrictionChanges.push({ hostId: u.id, restricted: false, reason });
        const copy: User = { ...u, newBookingsRestricted: false };
        delete copy.restrictionReason;
        delete copy.restrictedAt;
        return copy;
      }

      return u;
    });

    const nextAudit =
      pendingAuditEntries.length > 0
        ? [...pendingAuditEntries.reverse(), ...stateAfterCommission.audit].slice(0, 400)
        : stateAfterCommission.audit;

    return {
      ...stateAfterCommission,
      bookings: finalBookings,
      commissionEntries: nextEntries,
      users: nextUsers,
      audit: nextAudit,
    };
  });

  for (const n of pendingNotifications) {
    void emitCommercialNotification(n);
  }

  if (canWriteSupabase() && authSession.isAdmin) {
    for (const change of autoRestrictionChanges) {
      void persistSetHostBookingRestriction(change.hostId, change.restricted, change.reason).catch(
        () => {},
      );
    }
    for (const auditEntry of pendingAuditEntries) {
      void persistAuditOnly(auditEntry, authSession.uid ?? undefined).catch(() => {});
    }
    void triggerAutomationRunRemote(refDate).catch(() => {});
  }

  return summary;
}

