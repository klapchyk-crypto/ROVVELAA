import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as supabaseLib from "@/lib/supabase";
import { persistListing } from "@/modules/shared/supabase-service";
import type { Listing } from "@/modules/shared/types";

const calls: Array<{ table: string; op: string; payload?: unknown }> = [];
let nextUpdateResult: { data: Array<{ id: string }> | null; error: { message: string } | null } = {
  data: [{ id: "l-edit-1" }],
  error: null,
};

const mockClient = {
  from: vi.fn((table: string) => ({
    insert: vi.fn(async (payload: unknown) => {
      calls.push({ table, op: "insert", payload });
      return { error: null };
    }),
    upsert: vi.fn(async (payload: unknown) => {
      calls.push({ table, op: "upsert", payload });
      return { error: null };
    }),
    update: vi.fn((payload: unknown) => {
      calls.push({ table, op: "update", payload });
      return {
        eq: vi.fn(() => ({
          select: vi.fn(async () => nextUpdateResult),
        })),
      };
    }),
    delete: vi.fn(() => {
      calls.push({ table, op: "delete" });
      const resolved = Promise.resolve({ error: null });
      const filterChain = {
        eq: vi.fn(() => filterChain),
        then: resolved.then.bind(resolved),
        catch: resolved.catch.bind(resolved),
      };
      return filterChain;
    }),
  })),
};

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: "l-edit-1",
    category: "house",
    status: "published",
    isDemo: false,
    hostId: "u-host-1",
    hostUid: "auth-uid-1",
    pausedBy: "",
    moderationNote: "",
    title: "Будинок біля лісу",
    description: "Затишний будинок для сімейного відпочинку в Карпатах з каміном та терасою.",
    guests: 4,
    sleeps: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 1,
    features: ["Тераса"],
    country: "Україна",
    region: "lviv",
    city: "Славське",
    address: "вул. Карпатська, 12",
    lat: 48.848,
    lng: 23.451,
    photos: ["https://storage.example.com/1.jpg", "https://storage.example.com/2.jpg"],
    amenities: ["wifi", "parking"],
    price: 3200,
    currency: "UAH",
    includedGuests: 2,
    extraGuestFee: 300,
    minNights: 2,
    deposit: 1000,
    cancellation: "moderate",
    checkIn: "15:00",
    checkOut: "11:00",
    acceptedPaymentMethods: ["cash"],
    paymentInstructions: "",
    blockedDates: ["2027-08-01"],
    seasonal: [],
    rating: 4.8,
    reviewsCount: 3,
    views: 50,
    createdAt: "2026-03-01T10:00:00",
    updatedAt: "2026-03-01T10:00:00",
    history: [],
    ...overrides,
  };
}

describe("persistListing Supabase mutation safety", () => {
  beforeEach(() => {
    calls.length = 0;
    nextUpdateResult = { data: [{ id: "l-edit-1" }], error: null };
    vi.spyOn(supabaseLib, "isSupabaseConfigured").mockReturnValue(true);
    vi.spyOn(supabaseLib, "getSupabaseBrowserClient").mockReturnValue(mockClient as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses .update() without host_id/host_auth_uid when editing an existing listing", async () => {
    const listing = makeListing();
    await persistListing(listing, false);

    const listingCalls = calls.filter((c) => c.table === "listings");
    expect(listingCalls).toHaveLength(1);
    expect(listingCalls[0]?.op).toBe("update");
    const payload = listingCalls[0]?.payload as Record<string, unknown>;
    expect(payload["id"]).toBeUndefined();
    expect(payload["host_id"]).toBeUndefined();
    expect(payload["host_auth_uid"]).toBeUndefined();
    expect(payload["title"]).toBe("Будинок біля лісу");
    expect(calls.some((c) => c.table === "listings" && c.op === "upsert")).toBe(false);
  });

  it("throws clear RLS error when .update() affects 0 rows", async () => {
    nextUpdateResult = { data: [], error: null };
    await expect(persistListing(makeListing(), false)).rejects.toThrow(/RLS/i);
  });

  it("uses .insert() with ownership columns when creating a new listing", async () => {
    await persistListing(makeListing({ id: "l-new-1" }), true);

    const listingCalls = calls.filter((c) => c.table === "listings");
    expect(listingCalls).toHaveLength(1);
    expect(listingCalls[0]?.op).toBe("insert");
    const payload = listingCalls[0]?.payload as Record<string, unknown>;
    expect(payload["id"]).toBe("l-new-1");
    expect(payload["host_id"]).toBe("u-host-1");
    expect(payload["host_auth_uid"]).toBe("auth-uid-1");
  });

  it("deduplicates amenities, trims empty/duplicate photos, and assigns unique seasonal IDs on update", async () => {
    const listing = makeListing({
      photos: [
        " https://storage.example.com/1.jpg ",
        "",
        "https://storage.example.com/1.jpg",
        "https://storage.example.com/2.jpg",
      ],
      amenities: ["wifi", "wifi", "parking", " "],
      seasonal: [
        { id: "", from: "2027-07-01", to: "2027-07-05", price: 4500, label: "Липень" },
        { id: "", from: "2027-08-01", to: "2027-08-05", price: 4800, label: "Серпень" },
      ],
    });

    await persistListing(listing, false);

    const photoInsert = calls.find((c) => c.table === "listing_photos" && c.op === "insert");
    expect(photoInsert?.payload).toHaveLength(2);

    const amenityInsert = calls.find((c) => c.table === "listing_amenities" && c.op === "insert");
    expect(amenityInsert?.payload).toEqual([
      { listing_id: "l-edit-1", amenity_code: "wifi" },
      { listing_id: "l-edit-1", amenity_code: "parking" },
    ]);

    const seasonalInsert = calls.find((c) => c.table === "seasonal_prices" && c.op === "insert");
    const seasonalRows = seasonalInsert?.payload as Array<{ id: string }>;
    expect(seasonalRows).toHaveLength(2);
    expect(seasonalRows[0]?.id).toBeTruthy();
    expect(seasonalRows[1]?.id).toBeTruthy();
    expect(seasonalRows[0]?.id).not.toBe(seasonalRows[1]?.id);
  });
});
