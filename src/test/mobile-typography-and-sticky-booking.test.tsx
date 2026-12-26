import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import { addDays, toISODate } from "@/modules/shared/format";
import {
  getState,
  resetDemo,
  setAuthSessionForTests,
  setCatalogSyncForTests,
  setRole,
  setState,
} from "@/modules/shared/store";
import { inputClass } from "@/modules/shared/ui/primitives";
import { ListingCard } from "@/modules/travel/ListingCard";
import { routeTree } from "@/routeTree.gen";

function seedListingAndUsers(options?: { hostRestricted?: boolean }) {
  const hostId = "host-mobile-1";
  const hostUid = "uid-host-mobile-1";
  const travelerId = "traveler-mobile-1";
  const travelerUid = "uid-traveler-mobile-1";
  const listingId = "listing-mobile-1";

  setState((s) => ({
    ...s,
    users: [
      ...s.users.filter((u) => ![hostId, travelerId].includes(u.id)),
      {
        id: hostId,
        uid: hostUid,
        name: "Ігор Карпатський",
        email: "host.mobile@rovvela.test",
        phone: "+380671112299",
        role: "host",
        canHost: true,
        status: "active",
        newBookingsRestricted: Boolean(options?.hostRestricted),
        city: "Яремче",
        joinedAt: "2026-01-12",
        lastActive: new Date().toISOString(),
        about: "Власник будинку в горах",
        legalAcceptedVersion: "3.0",
        legalAcceptedAt: new Date().toISOString(),
        activity: [],
      },
      {
        id: travelerId,
        uid: travelerUid,
        name: "Олена Мандрівниця",
        email: "traveler.mobile@rovvela.test",
        phone: "+380931112299",
        role: "traveler",
        canHost: false,
        status: "active",
        city: "Львів",
        joinedAt: "2026-02-01",
        lastActive: new Date().toISOString(),
        about: "Мандрівниця",
        legalAcceptedVersion: "3.0",
        legalAcceptedAt: new Date().toISOString(),
        activity: [],
      },
    ],
    listings: [
      ...s.listings.filter((l) => l.id !== listingId),
      {
        id: listingId,
        hostId,
        hostUid,
        category: "cottage",
        title: "Панорамний будинок над Прутом",
        description: "Тихий дерев'яний будинок із терасою, каміном та видом на гори.",
        guests: 4,
        sleeps: 4,
        bedrooms: 2,
        beds: 2,
        bathrooms: 1,
        features: ["Тераса", "Камін", "Вид на гори"],
        country: "Україна",
        region: "ivano-frankivsk",
        city: "Яремче",
        address: "вул. Свободи, 18",
        lat: 48.449,
        lng: 24.552,
        photos: ["https://storage.example.com/prut-house.jpg"],
        amenities: ["wifi", "parking", "kitchen"],
        price: 3200,
        currency: "UAH",
        includedGuests: 2,
        extraGuestFee: 300,
        minNights: 1,
        deposit: 0,
        cancellation: "moderate",
        checkIn: "14:00",
        checkOut: "12:00",
        acceptedPaymentMethods: ["cash", "card_to_owner"],
        paymentInstructions: "Оплата безпосередньо власнику при заселенні.",
        pausedBy: "",
        moderationNote: "",
        rating: 4.9,
        reviewsCount: 12,
        views: 42,
        status: "published",
        blockedDates: [],
        seasonal: [],
        history: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    bookings: [],
    notifications: [],
    role: "traveler",
    currentUserId: travelerId,
  }));

  return { hostId, hostUid, travelerId, travelerUid, listingId };
}

function actAsUser(role: "traveler" | "host", userId: string) {
  const user = getState().users.find((u) => u.id === userId);
  setRole(role);
  setState((s) => ({ ...s, role, currentUserId: userId }));
  setAuthSessionForTests({
    authReady: true,
    uid: user?.uid ?? userId,
    email: user?.email ?? `${role}@rovvela.test`,
    emailVerified: true,
    displayName: user?.name ?? role,
    photoURL: null,
    isAdmin: false,
    accountRole: role,
    canHost: role === "host",
    isTester: false,
    passwordRecovery: false,
    dbSeeded: true,
    syncing: false,
  });
}

async function renderAtPath(initialUrl: string, onReady?: () => void) {
  if (onReady) onReady();
  const history = createMemoryHistory({ initialEntries: [initialUrl] });
  const router = createRouter({
    routeTree,
    history,
    trailingSlash: "never",
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const utils = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    if (onReady) onReady();
  });
  return { router, ...utils };
}

describe("Mobile typography & Sticky Mobile Booking Bar on /listing/:id", () => {
  beforeEach(() => {
    resetDemo();
    setLocale("uk");
    setCatalogSyncForTests({ status: "ready", refreshing: false });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders sticky mobile booking bar for travelers with price per night, lg:hidden, and readable mobile typography", async () => {
    const { travelerId, listingId } = seedListingAndUsers();

    const { container } = await renderAtPath(`/listing/${listingId}`, () =>
      actAsUser("traveler", travelerId),
    );

    const stickyBar = screen.getByTestId("mobile-sticky-booking-bar");
    expect(stickyBar).toBeTruthy();
    expect(stickyBar.className).toContain("fixed");
    expect(stickyBar.className).toContain("bottom-0");
    expect(stickyBar.className).toContain("lg:hidden");

    expect(stickyBar.textContent).toContain("3");
    expect(stickyBar.textContent).toContain("200");
    expect(stickyBar.textContent).toContain("₴");
    expect(stickyBar.textContent).toContain("ніч");

    const stickyButton = screen.getByTestId("mobile-sticky-book-button");
    expect(stickyButton.textContent?.trim()).toBe("Забронювати");
    expect((stickyButton as HTMLButtonElement).disabled).toBe(false);

    // Footer includes extra bottom padding on mobile so links are never hidden behind the sticky bar
    const footer = container.querySelector("footer");
    expect(footer?.className).toContain("pb-28");
    expect(footer?.className).toContain("lg:pb-8");

    // Verify upgraded mobile typography scale on ListingPage
    const h1 = screen.getByRole("heading", { level: 1, name: /Панорамний будинок над Прутом/ });
    expect(h1.className).toContain("text-[26px]");
    const sectionHeading = screen.getByRole("heading", { level: 2, name: "Опис" });
    expect(sectionHeading.className).toContain("text-[22px]");
    expect(inputClass).toContain("text-base");
  });

  it("scrolls to the booking card when clicking sticky CTA before dates are chosen", async () => {
    const { travelerId, listingId } = seedListingAndUsers();

    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    await renderAtPath(`/listing/${listingId}`, () => actAsUser("traveler", travelerId));

    const stickyButton = screen.getByTestId("mobile-sticky-book-button");
    fireEvent.click(stickyButton);

    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(getState().bookings.length).toBe(0);
  });

  it("shows live total after selecting dates and executes existing instant booking flow from sticky CTA", async () => {
    const { travelerId, listingId } = seedListingAndUsers();

    const { router } = await renderAtPath(`/listing/${listingId}`, () =>
      actAsUser("traveler", travelerId),
    );

    const from = addDays(toISODate(new Date()), 10);
    const to = addDays(from, 2);

    const checkinInput = screen.getByLabelText("Дата заїзду") as HTMLInputElement;
    const checkoutInput = screen.getByLabelText("Дата виїзду") as HTMLInputElement;

    fireEvent.change(checkinInput, { target: { value: from } });
    fireEvent.change(checkoutInput, { target: { value: to } });

    const stickyBar = screen.getByTestId("mobile-sticky-booking-bar");
    await waitFor(() => {
      expect(stickyBar.textContent).toContain("разом");
      expect(stickyBar.textContent).toContain("6");
      expect(stickyBar.textContent).toContain("400");
    });

    const stickyButton = within(stickyBar).getByTestId("mobile-sticky-book-button");
    fireEvent.click(stickyButton);

    await waitFor(() => {
      expect(getState().bookings.length).toBe(1);
      expect(getState().bookings[0]?.listingId).toBe(listingId);
      expect(getState().bookings[0]?.from).toBe(from);
      expect(getState().bookings[0]?.to).toBe(to);
      expect(router.state.location.pathname).toBe("/account/bookings");
    });
  });

  it("hides sticky mobile booking bar when viewing own listing as the owner", async () => {
    const { hostId, listingId } = seedListingAndUsers();

    const { container } = await renderAtPath(`/listing/${listingId}`, () =>
      actAsUser("host", hostId),
    );

    expect(screen.queryByTestId("mobile-sticky-booking-bar")).toBeNull();
    const footer = container.querySelector("footer");
    expect(footer?.className).not.toContain("pb-28");
  });

  it("disables sticky mobile booking button when host is temporarily restricted", async () => {
    const { travelerId, listingId } = seedListingAndUsers({ hostRestricted: true });

    await renderAtPath(`/listing/${listingId}`, () => actAsUser("traveler", travelerId));

    const stickyButton = screen.getByTestId("mobile-sticky-book-button") as HTMLButtonElement;
    expect(stickyButton.disabled).toBe(true);
  });

  it("shifts SupportAssistantWidget above sticky booking bar on listing pages", async () => {
    const { travelerId, listingId } = seedListingAndUsers();
    await renderAtPath(`/listing/${listingId}`, () => actAsUser("traveler", travelerId));

    const launcher = screen.getByRole("button", { name: "Відкрити помічника підтримки ROVVELA" });
    expect(launcher.parentElement?.className).toContain("bottom-[5.5rem]");
    expect(launcher.parentElement?.className).toContain("lg:bottom-5");
  });

  it("applies upgraded mobile typography classes on ListingCard", async () => {
    const { listingId } = seedListingAndUsers();
    const listing = getState().listings.find((l) => l.id === listingId)!;

    const history = createMemoryHistory({ initialEntries: ["/"] });
    const router = createRouter({
      routeTree,
      history,
      trailingSlash: "never",
      context: { queryClient: new QueryClient() },
    });
    await router.load();

    // Render ListingCard inside router context via HomePage or standalone check
    const { container } = render(
      <RouterProvider
        router={router}
        InnerWrap={({ children }) => (
          <>
            <ListingCard listing={listing} />
            <div className="hidden">{children}</div>
          </>
        )}
      />,
    );

    const heading = container.querySelector("h3");
    expect(heading?.className).toContain("text-[19px]");
    expect(heading?.className).toContain("sm:text-base");
  });
});
