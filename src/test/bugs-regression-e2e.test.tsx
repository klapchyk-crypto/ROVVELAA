import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeSpaInitialPath } from "@/lib/site-config";
import { addDays, toISODate } from "@/modules/shared/format";
import * as storeLib from "@/modules/shared/store";
import { routeTree } from "@/routeTree.gen";
import { getRescuedNotFoundHref } from "@/routes/__root";

function setupSignedInUser(role: "traveler" | "host" | "admin") {
  const uid = `uid-${role}-test`;
  const email = role === "admin" ? "klapchyk@gmail.com" : `${role}@rovvela.test`;
  const name =
    role === "admin"
      ? "Петро Адмін"
      : role === "host"
        ? "Олена Власник"
        : "Андрій Мандрівник";

  const applySession = () => {
    storeLib.setState((prev) => ({
      ...prev,
      role,
      users: [
        ...prev.users.filter((u) => u.id !== uid && u.uid !== uid),
        {
          id: uid,
          uid,
          name,
          email,
          phone: "+380671112233",
          role,
          canHost: role === "host" || role === "admin",
          status: "active",
          city: "Київ",
          joinedAt: "2026-01-10",
          lastActive: "2026-12-20T10:00:00",
          about: "Тестовий профіль",
          legalAcceptedVersion: "3.0",
          legalAcceptedAt: "2026-01-10T10:00:00",
          hostAgreementVersion: "3.0",
          hostAgreementAcceptedAt: "2026-01-10T10:00:00",
          activity: [],
        },
      ],
    }));

    storeLib.setAuthSessionForTests({
      authReady: true,
      uid,
      email,
      emailVerified: true,
      displayName: name,
      photoURL: null,
      isAdmin: role === "admin",
      accountRole: role,
      canHost: role === "host" || role === "admin",
      isTester: role === "admin",
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    if (role === "host" || role === "admin") {
      const hostVersion = storeLib.getCurrentHostAgreementVersion(storeLib.getState());
      storeLib.acceptHostLegalAgreement(hostVersion);
    }
  };

  applySession();
  return { uid, email, name, applySession };
}

async function renderAt(initialEntry: string, applySession?: () => void, basepath = "/") {
  if (applySession) applySession();
  const history = createMemoryHistory({ initialEntries: [initialEntry] });
  const router = createRouter({
    routeTree,
    basepath,
    trailingSlash: "never",
    history,
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const res = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    if (applySession) applySession();
  });
  return { router, history, ...res };
}

describe("ROVVELA Regression Suite — Numeric Inputs, Booking Completion & All 3 Cabinets Navigation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    storeLib.resetDemo();
    storeLib.setCatalogSyncForTests({
      status: "ready",
      refreshing: false,
      error: null,
      lastLoadedAt: Date.now(),
    });
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    storeLib.resetDemo();
  });

  it("1. ListingWizard numeric fields allow clean replacement (2 -> 3, never 13), zero entry (1 -> 0, never 10), and deletion across all steps", async () => {
    const { applySession } = setupSignedInUser("host");
    storeLib.startNewDraft();

    await renderAt("/host/add", applySession);

    // Step 1: guests, sleeps, bedrooms, bathrooms
    const guestsInput = (await screen.findByLabelText("Макс. гостей")) as HTMLInputElement;
    const sleepsInput = screen.getByLabelText("Спальних місць") as HTMLInputElement;
    const bedroomsInput = screen.getByLabelText("Спалень") as HTMLInputElement;
    const bathroomsInput = screen.getByLabelText("Санвузлів") as HTMLInputElement;

    // Initial guests = 2; clear to empty -> must stay empty (not snap to 1!), then type 3 -> "3" (not "13")
    fireEvent.focus(guestsInput);
    fireEvent.change(guestsInput, { target: { value: "" } });
    expect(guestsInput.value).toBe("");
    fireEvent.change(guestsInput, { target: { value: "3" } });
    expect(guestsInput.value).toBe("3");
    fireEvent.blur(guestsInput);
    expect(guestsInput.value).toBe("3");
    expect(storeLib.getState().draft?.form.guests).toBe(3);

    // Replace sleeps 2 -> select all & type 5
    fireEvent.focus(sleepsInput);
    fireEvent.change(sleepsInput, { target: { value: "5" } });
    fireEvent.blur(sleepsInput);
    expect(sleepsInput.value).toBe("5");
    expect(storeLib.getState().draft?.form.sleeps).toBe(5);
    expect(storeLib.getState().draft?.form.beds).toBe(5);

    // Bedrooms: replace 1 with 0 -> must become "0" (never "10")
    fireEvent.focus(bedroomsInput);
    fireEvent.change(bedroomsInput, { target: { value: "" } });
    expect(bedroomsInput.value).toBe("");
    fireEvent.change(bedroomsInput, { target: { value: "0" } });
    fireEvent.blur(bedroomsInput);
    expect(bedroomsInput.value).toBe("0");
    expect(storeLib.getState().draft?.form.bedrooms).toBe(0);

    // Bathrooms: replace 1 with 0, then replace 0 with 2 -> "2" (never "02")
    fireEvent.focus(bathroomsInput);
    fireEvent.change(bathroomsInput, { target: { value: "" } });
    fireEvent.change(bathroomsInput, { target: { value: "0" } });
    expect(bathroomsInput.value).toBe("0");
    fireEvent.change(bathroomsInput, { target: { value: "02" } });
    expect(bathroomsInput.value).toBe("2");
    fireEvent.blur(bathroomsInput);
    expect(storeLib.getState().draft?.form.bathrooms).toBe(2);

    // Clearing a min=1 field and blurring safely restores min=1 without mid-typing snap
    fireEvent.focus(guestsInput);
    fireEvent.change(guestsInput, { target: { value: "" } });
    expect(guestsInput.value).toBe("");
    fireEvent.blur(guestsInput);
    expect(guestsInput.value).toBe("1");
    expect(storeLib.getState().draft?.form.guests).toBe(1);

    // Step 6: minNights
    fireEvent.click(screen.getByRole("button", { name: /Правила проживання/i }));
    const minNightsInput = (await screen.findByLabelText("Мін. кількість ночей")) as HTMLInputElement;
    fireEvent.focus(minNightsInput);
    fireEvent.change(minNightsInput, { target: { value: "" } });
    expect(minNightsInput.value).toBe("");
    fireEvent.change(minNightsInput, { target: { value: "4" } });
    fireEvent.blur(minNightsInput);
    expect(minNightsInput.value).toBe("4");
    expect(storeLib.getState().draft?.form.minNights).toBe(4);

    // Step 7: price, deposit, includedGuests, extraGuestFee
    fireEvent.click(screen.getByRole("button", { name: /Ціна/i }));
    const priceInput = (await screen.findByLabelText("Базова ціна за ніч")) as HTMLInputElement;
    const depositInput = screen.getByLabelText("Застава (опційно)") as HTMLInputElement;
    const includedInput = screen.getByLabelText("Включено гостей у базову ціну") as HTMLInputElement;
    const extraInput = screen.getByLabelText("Доплата за додаткового гостя / ніч") as HTMLInputElement;

    fireEvent.focus(priceInput);
    fireEvent.change(priceInput, { target: { value: "" } });
    fireEvent.change(priceInput, { target: { value: "3500" } });
    fireEvent.blur(priceInput);
    expect(priceInput.value).toBe("3500");
    expect(storeLib.getState().draft?.form.price).toBe(3500);

    fireEvent.focus(depositInput);
    fireEvent.change(depositInput, { target: { value: "1000" } });
    fireEvent.blur(depositInput);
    expect(depositInput.value).toBe("1000");
    expect(storeLib.getState().draft?.form.deposit).toBe(1000);

    fireEvent.focus(includedInput);
    fireEvent.change(includedInput, { target: { value: "" } });
    fireEvent.change(includedInput, { target: { value: "4" } });
    fireEvent.blur(includedInput);
    expect(includedInput.value).toBe("4");
    expect(storeLib.getState().draft?.form.includedGuests).toBe(4);

    fireEvent.focus(extraInput);
    fireEvent.change(extraInput, { target: { value: "450" } });
    fireEvent.blur(extraInput);
    expect(extraInput.value).toBe("450");
    expect(storeLib.getState().draft?.form.extraGuestFee).toBe(450);
  });

  it("2. Completing a booking on ListingPage navigates directly to /account/bookings with the new booking and NEVER hangs on redirect", async () => {
    const { uid, applySession } = setupSignedInUser("traveler");
    // Ensure a published real (non-demo) listing exists so a regular traveler can book it
    const baseListing = storeLib.getState().listings.find((l) => l.status === "published");
    expect(baseListing).toBeTruthy();
    const realListingId = "l-real-booking-test";
    const realListingTitle = "Реальний котедж у Карпатах";
    storeLib.setState((prev) => ({
      ...prev,
      listings: [
        {
          ...baseListing!,
          id: realListingId,
          title: realListingTitle,
          isDemo: false,
          isTest: false,
          status: "published",
          hostId: "h-real-owner",
          hostUid: "h-real-owner",
        },
        ...prev.listings,
      ],
    }));

    const { router } = await renderAt(`/listing/${realListingId}`, applySession);

    const fromInput = (await screen.findByLabelText("Дата заїзду")) as HTMLInputElement;
    const toInput = screen.getByLabelText("Дата виїзду") as HTMLInputElement;

    const checkIn = addDays(toISODate(new Date()), 20);
    const checkOut = addDays(toISODate(new Date()), 23);

    fireEvent.change(fromInput, { target: { value: checkIn } });
    fireEvent.change(toInput, { target: { value: checkOut } });

    const bookBtn = await screen.findByRole("button", { name: /^Забронювати/i });
    expect((bookBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(bookBtn);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/account/bookings");
    });

    // Must render real TravelerBookingsPage and show the created booking, NEVER «Завершуємо перехід»
    expect(screen.queryByText(/Завершуємо перехід/i)).toBeNull();
    expect(await screen.findByRole("heading", { name: "Мої бронювання" })).toBeTruthy();
    expect(
      storeLib.getState().bookings.some(
        (b) => b.listingId === realListingId && (b.travelerId === uid || b.travelerUid === uid),
      ),
    ).toBe(true);
    expect(await screen.findByText(realListingTitle)).toBeTruthy();
  });

  it("3. Profile menu (RoleMenu) opens every personal cabinet section cleanly without redirect hangs", async () => {
    const { applySession } = setupSignedInUser("admin");

    const { router } = await renderAt("/", applySession);

    const checks: Array<{
      menuLabel: RegExp;
      expectedPath: string;
      expectedHeading: RegExp;
    }> = [
      {
        menuLabel: /Мої бронювання/i,
        expectedPath: "/account/bookings",
        expectedHeading: /Мої бронювання/i,
      },
      {
        menuLabel: /Повідомлення/i,
        expectedPath: "/account/messages",
        expectedHeading: /Повідомлення та сповіщення/i,
      },
      {
        menuLabel: /Сповіщення/i,
        expectedPath: "/account/notifications",
        expectedHeading: /Повідомлення та сповіщення/i,
      },
      {
        menuLabel: /Обране/i,
        expectedPath: "/account/favorites",
        expectedHeading: /Обране житло/i,
      },
      {
        menuLabel: /Мій профіль/i,
        expectedPath: "/account/profile",
        expectedHeading: /Мій профіль/i,
      },
    ];

    for (const item of checks) {
      const trigger = await screen.findByTestId("profile-menu-trigger");
      fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
      fireEvent.keyDown(trigger, { key: "Enter" });

      const link = await screen.findByRole("menuitem", { name: item.menuLabel });
      fireEvent.click(link);

      await waitFor(() => {
        expect(router.state.location.pathname).toBe(item.expectedPath);
      });
      expect(screen.queryByText(/Завершуємо перехід/i)).toBeNull();
      expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
      expect(await screen.findByRole("heading", { name: item.expectedHeading })).toBeTruthy();
    }
  });

  it("4. All three cabinets (Traveler /account/*, Host /host/*, Admin /control/*) open cleanly on desktop & mobile nav", async () => {
    const { applySession } = setupSignedInUser("admin");

    const routesToVerify: Array<{ path: string; expectedNavTestId: string }> = [
      { path: "/account/bookings", expectedNavTestId: "traveler-mobile-bottom-nav" },
      { path: "/account/favorites", expectedNavTestId: "traveler-mobile-bottom-nav" },
      { path: "/account/messages", expectedNavTestId: "traveler-mobile-bottom-nav" },
      { path: "/account/notifications", expectedNavTestId: "traveler-mobile-bottom-nav" },
      { path: "/account/profile", expectedNavTestId: "traveler-mobile-bottom-nav" },
      { path: "/host", expectedNavTestId: "host-mobile-bottom-nav" },
      { path: "/host/listings", expectedNavTestId: "host-mobile-bottom-nav" },
      { path: "/host/add", expectedNavTestId: "host-mobile-bottom-nav" },
      { path: "/host/bookings", expectedNavTestId: "host-mobile-bottom-nav" },
      { path: "/host/calendar", expectedNavTestId: "host-mobile-bottom-nav" },
      { path: "/host/commissions", expectedNavTestId: "host-mobile-bottom-nav" },
      { path: "/control", expectedNavTestId: "control-mobile-bottom-nav" },
      { path: "/control/listings", expectedNavTestId: "control-mobile-bottom-nav" },
      { path: "/control/bookings", expectedNavTestId: "control-mobile-bottom-nav" },
      { path: "/control/users", expectedNavTestId: "control-mobile-bottom-nav" },
      { path: "/control/commissions", expectedNavTestId: "control-mobile-bottom-nav" },
    ];

    for (const r of routesToVerify) {
      cleanup();
      await renderAt(r.path, applySession);

      expect(await screen.findByTestId(r.expectedNavTestId)).toBeTruthy();
      expect(screen.queryByText(/Завершуємо перехід/i)).toBeNull();
      expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
    }
  });

  it("5. NotFound rescue preserves subpath basepath (/ROVVELAA), normalizes case, and NEVER self-loops", async () => {
    // Never self-loop on canonical paths
    expect(getRescuedNotFoundHref("/account/bookings", "", "", "/")).toBeNull();
    expect(getRescuedNotFoundHref("/host", "", "", "/")).toBeNull();
    expect(getRescuedNotFoundHref("/control", "", "", "/")).toBeNull();
    expect(getRescuedNotFoundHref("/ROVVELAA/account/bookings", "", "", "/ROVVELAA/")).toBeNull();

    // Preserves basepath /ROVVELAA on subpath rescue instead of dropping it
    expect(getRescuedNotFoundHref("/ROVVELAA/account/unknown", "", "", "/ROVVELAA/")).toBe(
      "/ROVVELAA/account/bookings",
    );
    expect(getRescuedNotFoundHref("/ROVVELAA/bookings", "", "", "/ROVVELAA/")).toBe(
      "/ROVVELAA/account/bookings",
    );
    expect(getRescuedNotFoundHref("/ROVVELAA/host/unknown", "", "", "/ROVVELAA/")).toBe(
      "/ROVVELAA/host",
    );

    // Normalizes lowercase /rovvelaa/... -> /ROVVELAA/... when basepath is /ROVVELAA/
    expect(normalizeSpaInitialPath("/rovvelaa/account/bookings", "", "", "/ROVVELAA/")).toBe(
      "/ROVVELAA/account/bookings",
    );
    expect(getRescuedNotFoundHref("/rovvelaa/account/profile", "", "", "/ROVVELAA/")).toBe(
      "/ROVVELAA/account/profile",
    );

    // Verify subpath router actually navigates cleanly across all 5 /account/* routes under /ROVVELAA
    const { applySession } = setupSignedInUser("traveler");
    const { router } = await renderAt("/ROVVELAA/", applySession, "/ROVVELAA");

    for (const target of [
      "/account/bookings",
      "/account/messages",
      "/account/notifications",
      "/account/favorites",
      "/account/profile",
    ] as const) {
      await act(async () => {
        await router.navigate({ to: target });
      });
      await waitFor(() => {
        expect(router.state.location.pathname).toBe(target);
      });
      expect(screen.queryByText(/Завершуємо перехід/i)).toBeNull();
      expect(screen.queryByText("Сторінку не знайдено")).toBeNull();
    }
  });
});
