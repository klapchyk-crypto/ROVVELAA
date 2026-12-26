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

function seedListingAndUsers(options?: { hostRestricted?: boolean; blockedDates?: string[] }) {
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
        blockedDates: options?.blockedDates ?? [],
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

describe("Mobile typography, Sticky Booking Bar & Mobile Booking Parameters Sheet", () => {
  beforeEach(() => {
    resetDemo();
    setLocale("uk");
    setCatalogSyncForTests({ status: "ready", refreshing: false });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders persistent sticky mobile booking bar with price, summary trigger, lg:hidden, safe-area padding, and mobile typography", async () => {
    const { travelerId, listingId } = seedListingAndUsers();

    const { container } = await renderAtPath(`/listing/${listingId}`, () =>
      actAsUser("traveler", travelerId),
    );

    const stickyBar = screen.getByTestId("mobile-sticky-booking-bar");
    expect(stickyBar).toBeTruthy();
    expect(stickyBar.className).toContain("fixed");
    expect(stickyBar.className).toContain("bottom-0");
    expect(stickyBar.className).toContain("lg:hidden");
    expect(stickyBar.className).toContain("safe-area-inset-bottom");

    expect(stickyBar.textContent).toContain("3");
    expect(stickyBar.textContent).toContain("200");
    expect(stickyBar.textContent).toContain("₴");
    expect(stickyBar.textContent).toContain("Оберіть дати");
    expect(stickyBar.textContent).toContain("2 гості");

    const stickyButton = screen.getByTestId("mobile-sticky-book-button");
    expect(stickyButton.textContent?.trim()).toBe("Забронювати");
    expect((stickyButton as HTMLButtonElement).disabled).toBe(false);

    // Footer includes extra bottom padding on mobile so links are never hidden behind the sticky bar
    const footer = container.querySelector("footer");
    expect(footer?.className).toContain("pb-28");
    expect(footer?.className).toContain("lg:pb-8");

    // Upgraded mobile typography scale
    const h1 = screen.getByRole("heading", { level: 1, name: /Панорамний будинок над Прутом/ });
    expect(h1.className).toContain("text-[26px]");
    const sectionHeading = screen.getByRole("heading", { level: 2, name: "Опис" });
    expect(sectionHeading.className).toContain("text-[22px]");
    expect(inputClass).toContain("text-base");
  });

  it("opens full booking parameters sheet from sticky bar, navigates calendar months, respects owner blocks, manages adults/children/ages & capacity, and completes real booking", async () => {
    const now = new Date();
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const blockedIso = toISODate(new Date(nextMonthStart.getFullYear(), nextMonthStart.getMonth(), 5));
    const checkInIso = toISODate(new Date(nextMonthStart.getFullYear(), nextMonthStart.getMonth(), 10));
    const checkOutIso = addDays(checkInIso, 2);

    const { travelerId, listingId } = seedListingAndUsers({ blockedDates: [blockedIso] });

    const { router } = await renderAtPath(`/listing/${listingId}`, () =>
      actAsUser("traveler", travelerId),
    );

    // Open booking sheet by tapping the sticky bar summary trigger
    fireEvent.click(screen.getByTestId("mobile-sticky-summary-trigger"));

    const sheet = screen.getByTestId("mobile-booking-sheet");
    expect(sheet).toBeTruthy();

    // Navigate forward 1 month inside the sheet's calendar
    const nextMonthBtn = within(sheet).getByRole("button", { name: "Наступний місяць" });
    fireEvent.click(nextMonthBtn);

    // Verify owner-blocked date is disabled in sheet calendar
    const blockedBtn = sheet.querySelector(`button[data-date="${blockedIso}"]`) as HTMLButtonElement | null;
    expect(blockedBtn).toBeTruthy();
    expect(blockedBtn?.disabled).toBe(true);
    expect(blockedBtn?.dataset.state).toBe("blocked");

    // Pick check-in and check-out dates (2 nights)
    const checkInBtn = sheet.querySelector(`button[data-date="${checkInIso}"]`) as HTMLButtonElement | null;
    const checkOutBtn = sheet.querySelector(`button[data-date="${checkOutIso}"]`) as HTMLButtonElement | null;
    expect(checkInBtn).toBeTruthy();
    expect(checkOutBtn).toBeTruthy();

    fireEvent.click(checkInBtn!);
    fireEvent.click(checkOutBtn!);

    // Verify dates & base price (2 nights * 3200 = 6400 UAH for 2 adults)
    await waitFor(() => {
      const totalEl = within(sheet).getByTestId("mobile-sheet-total");
      expect(totalEl.textContent).toContain("6");
      expect(totalEl.textContent).toContain("400");
    });

    // Adjust guests: start is 2 adults, 0 children; add 2 children -> hits max capacity (4 guests)
    const addChildBtn = within(sheet).getByRole("button", { name: "Збільшити кількість дітей" });
    const addAdultBtn = within(sheet).getByRole("button", { name: "Збільшити кількість дорослих" });

    fireEvent.click(addChildBtn);
    fireEvent.click(addChildBtn);

    expect(within(sheet).getByTestId("sheet-adults-count").textContent).toBe("2");
    expect(within(sheet).getByTestId("sheet-children-count").textContent).toBe("2");

    // Capacity cap enforced (listing.guests = 4): both "+" buttons are disabled
    expect((addChildBtn as HTMLButtonElement).disabled).toBe(true);
    expect((addAdultBtn as HTMLButtonElement).disabled).toBe(true);
    expect(within(sheet).getByTestId("sheet-capacity-note")).toBeTruthy();

    // Child age selectors appear for both children and can be changed
    const child1AgeSelect = within(sheet).getByLabelText("Вік дитини 1") as HTMLSelectElement;
    const child2AgeSelect = within(sheet).getByLabelText("Вік дитини 2") as HTMLSelectElement;
    fireEvent.change(child1AgeSelect, { target: { value: "4" } });
    fireEvent.change(child2AgeSelect, { target: { value: "11" } });
    expect(child1AgeSelect.value).toBe("4");
    expect(child2AgeSelect.value).toBe("11");

    // Live total updates with extra guest fees: 2 nights * (3200 + 2 extra guests * 300) = 7600 UAH
    await waitFor(() => {
      const totalEl = within(sheet).getByTestId("mobile-sheet-total");
      expect(totalEl.textContent).toContain("7");
      expect(totalEl.textContent).toContain("600");
    });

    // Click "Продовжити бронювання" to execute ROVVELA's real booking flow
    const continueBtn = within(sheet).getByTestId("mobile-sheet-continue-button");
    expect(continueBtn.textContent?.trim()).toBe("Продовжити бронювання");
    fireEvent.click(continueBtn);

    await waitFor(() => {
      expect(getState().bookings.length).toBe(1);
      const booking = getState().bookings[0];
      expect(booking?.listingId).toBe(listingId);
      expect(booking?.from).toBe(checkInIso);
      expect(booking?.to).toBe(checkOutIso);
      expect(booking?.guests).toBe(4);
      expect(booking?.total).toBe(7600);
      expect(router.state.location.pathname).toBe("/account/bookings");
    });
  });

  it("supports switching calendar months backward and forward cleanly inside the sheet", async () => {
    const { travelerId, listingId } = seedListingAndUsers();

    await renderAtPath(`/listing/${listingId}`, () => actAsUser("traveler", travelerId));

    fireEvent.click(screen.getByTestId("mobile-sticky-book-button"));
    const sheet = screen.getByTestId("mobile-booking-sheet");

    const initialHeader = sheet.querySelector("h3 + div h3, section h3")?.textContent;
    expect(initialHeader).toBeTruthy();

    const nextBtn = within(sheet).getByRole("button", { name: "Наступний місяць" });
    const prevBtn = within(sheet).getByRole("button", { name: "Попередній місяць" });

    fireEvent.click(nextBtn);
    expect(within(sheet).getByRole("button", { name: "Сьогодні" })).toBeTruthy();
    fireEvent.click(prevBtn);
    expect(within(sheet).queryByRole("button", { name: "Сьогодні" })).toBeNull();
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

  it("renders sticky booking bar and open booking sheet cleanly across 360, 390, 414, and 430 px mobile viewports", async () => {
    const { travelerId, listingId } = seedListingAndUsers();
    const widths = [360, 390, 414, 430];

    for (const width of widths) {
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        writable: true,
        value: width,
      });
      window.dispatchEvent(new Event("resize"));

      await renderAtPath(`/listing/${listingId}`, () => actAsUser("traveler", travelerId));

      const stickyBar = screen.getByTestId("mobile-sticky-booking-bar");
      expect(stickyBar.className).toContain("fixed");
      expect(stickyBar.className).toContain("inset-x-0");
      expect(stickyBar.className).toContain("bottom-0");

      fireEvent.click(screen.getByTestId("mobile-sticky-book-button"));
      const sheet = screen.getByTestId("mobile-booking-sheet");
      expect(sheet.className).toContain("max-h-[92dvh]");
      expect(sheet.className).toContain("w-full");
      expect(within(sheet).getByTestId("mobile-sheet-continue-button")).toBeTruthy();

      fireEvent.click(within(sheet).getByRole("button", { name: "Закрити вікно бронювання" }));
      expect(screen.queryByTestId("mobile-booking-sheet")).toBeNull();
      cleanup();
    }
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
