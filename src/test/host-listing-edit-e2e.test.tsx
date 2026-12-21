import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as storeLib from "@/modules/shared/store";
import type { Listing } from "@/modules/shared/types";
import { routeTree } from "@/routeTree.gen";

function setupSignedInHost(uid = "uid-host-edit-owner") {
  const email = "owner-edit@rovvela.test";
  const name = "Іван Власник";

  const applySession = () => {
    storeLib.setState((prev) => ({
      ...prev,
      role: "host",
      users: [
        ...prev.users.filter((u) => u.id !== uid && u.uid !== uid),
        {
          id: uid,
          uid,
          name,
          email,
          phone: "+380671234567",
          role: "host",
          canHost: true,
          status: "active",
          city: "Львів",
          joinedAt: "2026-01-10",
          lastActive: "2026-12-20T10:00:00",
          about: "Власник будинку в Карпатах",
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
      isAdmin: false,
      accountRole: "host",
      canHost: true,
      isTester: false,
      passwordRecovery: false,
      dbSeeded: true,
      syncing: false,
    });

    const hostVersion = storeLib.getCurrentHostAgreementVersion(storeLib.getState());
    storeLib.acceptHostLegalAgreement(hostVersion);
  };

  applySession();
  return { uid, email, name, applySession };
}

function makeHouseListing(hostUid: string, overrides: Partial<Listing> = {}): Listing {
  return {
    id: "l-host-house-1",
    category: "house",
    status: "published",
    isDemo: false,
    hostId: hostUid,
    hostUid,
    pausedBy: "",
    moderationNote: "",
    title: "Дерев'яний будинок біля лісу у Славському",
    description:
      "Просторий сімейний будинок у Карпатах з каміном, панорамною терасою, швидким Wi-Fi, кухнею та мангалом для комфортного відпочинку.",
    guests: 6,
    sleeps: 6,
    bedrooms: 3,
    beds: 4,
    bathrooms: 2,
    features: ["Вид на гори"],
    country: "Україна",
    region: "lviv",
    city: "Славське",
    address: "вул. Шевченка, 45",
    lat: 48.848,
    lng: 23.451,
    photos: [
      "https://storage.example.com/house-1.jpg",
      "https://storage.example.com/house-2.jpg",
      "https://storage.example.com/house-3.jpg",
    ],
    amenities: ["wifi", "parking", "kitchen"],
    price: 4200,
    currency: "UAH",
    includedGuests: 4,
    extraGuestFee: 350,
    minNights: 2,
    deposit: 1500,
    cancellation: "moderate",
    checkIn: "15:00",
    checkOut: "11:00",
    acceptedPaymentMethods: ["cash", "card_to_owner"],
    paymentInstructions: "",
    blockedDates: ["2027-07-10"],
    seasonal: [],
    rating: 4.9,
    reviewsCount: 5,
    views: 120,
    createdAt: "2026-02-01T10:00:00",
    updatedAt: "2026-02-01T10:00:00",
    history: [{ at: "2026-02-01T10:00:00", actor: "Іван Власник", action: "Створено", note: "" }],
    ...overrides,
  };
}

async function renderAt(initialEntry: string, applySession?: () => void) {
  if (applySession) applySession();
  const history = createMemoryHistory({ initialEntries: [initialEntry] });
  const router = createRouter({
    routeTree,
    trailingSlash: "never",
    history,
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const res = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 15));
    if (applySession) applySession();
  });
  return { router, history, ...res };
}

describe("Host Listing Edit Route & Full Edit-Save-Reopen Cycle", () => {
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

  it("opens /host/listings/$id/edit without LazyRouteErrorBoundary crash, loads all fields, saves edits, and persists across reopen", async () => {
    const { uid, applySession } = setupSignedInHost();
    const house = makeHouseListing(uid);

    storeLib.setState((prev) => ({
      ...prev,
      listings: [house, ...prev.listings],
    }));

    // 1. Open /host/listings/$id/edit directly (simulating deep-link or browser refresh)
    const { router } = await renderAt(`/host/listings/${house.id}/edit`, applySession);

    // Must render the edit wizard heading and NEVER the LazyRouteErrorBoundary fallback
    expect(await screen.findByText("Редагування об'єкта")).toBeTruthy();
    expect(screen.queryByText(/Не вдалося завантажити розділ/i)).toBeNull();

    // Existing title & guests should be loaded cleanly into Step 1
    const titleInput = (await screen.findByDisplayValue(house.title)) as HTMLInputElement;
    const guestsInput = screen.getByLabelText("Макс. гостей") as HTMLInputElement;
    expect(guestsInput.value).toBe("6");

    // 2. Modify Step 1 fields (title & max guests)
    const updatedTitle = "Оновлений дерев'яний будинок біля лісу";
    fireEvent.change(titleInput, { target: { value: updatedTitle } });
    fireEvent.focus(guestsInput);
    fireEvent.change(guestsInput, { target: { value: "8" } });
    fireEvent.blur(guestsInput);

    // 3. Navigate to Step 7 (Price) and modify nightly price
    fireEvent.click(screen.getByRole("button", { name: /Ціна/i }));
    const priceInput = (await screen.findByLabelText("Базова ціна за ніч")) as HTMLInputElement;
    expect(priceInput.value).toBe("4200");
    fireEvent.focus(priceInput);
    fireEvent.change(priceInput, { target: { value: "5100" } });
    fireEvent.blur(priceInput);

    // 4. Navigate to Step 9 (Review & Save), verify summary, tick agreement, and save
    fireEvent.click(screen.getByRole("button", { name: /Перевірка та публікація/i }));
    expect(await screen.findByText(updatedTitle)).toBeTruthy();

    const agreeCheckbox = screen.getByRole("checkbox");
    fireEvent.click(agreeCheckbox);

    const saveBtn = screen.getByRole("button", { name: /Зберегти зміни/i });
    await act(async () => {
      fireEvent.click(saveBtn);
      await new Promise((r) => setTimeout(r, 20));
    });

    // Should navigate back to /host/listings with persisted updated values
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/host/listings");
    });

    const persisted = storeLib.getState().listings.find((l) => l.id === house.id);
    expect(persisted).toBeDefined();
    expect(persisted?.title).toBe(updatedTitle);
    expect(persisted?.guests).toBe(8);
    expect(persisted?.price).toBe(5100);
    expect(persisted?.status).toBe("published");
    expect(await screen.findByText(updatedTitle)).toBeTruthy();

    // 5. Reopen editing via the "Редагувати" button on /host/listings -> verify updated data reloads cleanly
    const editButtons = screen.getAllByRole("button", { name: /Редагувати/i });
    await act(async () => {
      fireEvent.click(editButtons[0]!);
      await new Promise((r) => setTimeout(r, 20));
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/host/listings/${house.id}/edit`);
    });
    expect(screen.queryByText(/Не вдалося завантажити розділ/i)).toBeNull();
    expect(await screen.findByDisplayValue(updatedTitle)).toBeTruthy();
    expect((screen.getByLabelText("Макс. гостей") as HTMLInputElement).value).toBe("8");

    fireEvent.click(screen.getByRole("button", { name: /Ціна/i }));
    expect(((await screen.findByLabelText("Базова ціна за ніч")) as HTMLInputElement).value).toBe(
      "5100",
    );
  });

  it("handles unauthorized, blocked, and partial-legacy listings cleanly without crashing HostLayout", async () => {
    const { uid, applySession } = setupSignedInHost();
    const foreignListing = makeHouseListing("uid-someone-else", {
      id: "l-foreign-house",
      title: "Чужий будинок",
    });
    const blockedListing = makeHouseListing(uid, {
      id: "l-blocked-house",
      title: "Заблокований будинок",
      status: "blocked",
      moderationNote: "Порушення правил платформи",
    });

    storeLib.setState((prev) => ({
      ...prev,
      listings: [foreignListing, blockedListing, ...prev.listings],
    }));

    // Foreign listing -> clean inline restriction notice, NO error boundary crash
    await renderAt(`/host/listings/${foreignListing.id}/edit`, applySession);
    expect(await screen.findByText(/Доступ до редагування обмежено/i)).toBeTruthy();
    expect(screen.queryByText(/Не вдалося завантажити розділ/i)).toBeNull();
    cleanup();

    // Blocked listing -> clean inline moderation notice, NO error boundary crash
    await renderAt(`/host/listings/${blockedListing.id}/edit`, applySession);
    expect(await screen.findByText(/Об'єкт заблоковано адміністратором/i)).toBeTruthy();
    expect(screen.getByText(/Порушення правил платформи/i)).toBeTruthy();
    expect(screen.queryByText(/Не вдалося завантажити розділ/i)).toBeNull();
    cleanup();

    // Legacy listing with missing optional/array fields -> normalized cleanly on edit
    const legacyPartial = {
      ...makeHouseListing(uid, { id: "l-legacy-partial", title: "Будинок з мінімальними даними" }),
      features: undefined as unknown as string[],
      photos: undefined as unknown as string[],
      amenities: undefined as unknown as string[],
      blockedDates: undefined as unknown as string[],
      seasonal: undefined as unknown as Listing["seasonal"],
    } as Listing;

    storeLib.setState((prev) => ({
      ...prev,
      listings: [legacyPartial, ...prev.listings],
    }));

    await renderAt(`/host/listings/${legacyPartial.id}/edit`, applySession);
    expect(await screen.findByText("Редагування об'єкта")).toBeTruthy();
    expect(await screen.findByDisplayValue("Будинок з мінімальними даними")).toBeTruthy();
    expect(screen.queryByText(/Не вдалося завантажити розділ/i)).toBeNull();
  });

  it("shows loading state when direct-opening edit URL while Supabase data is still syncing, then opens form once loaded", async () => {
    const { uid, applySession } = setupSignedInHost();
    const house = makeHouseListing(uid, { id: "l-sync-house", title: "Будинок після синхронізації" });

    let catalogLoaded = false;
    const applySyncingSession = () => {
      applySession();
      if (!catalogLoaded) {
        storeLib.setCatalogSyncForTests({
          status: "loading",
          refreshing: true,
          error: null,
          lastLoadedAt: null,
        });
      }
    };

    await renderAt(`/host/listings/${house.id}/edit`, applySyncingSession);
    expect(await screen.findByText(/Завантаження даних об'єкта/i)).toBeTruthy();
    expect(screen.queryByText(/Об'єкт не знайдено/i)).toBeNull();

    // Simulate Supabase sync completion delivering the host's listing
    await act(async () => {
      catalogLoaded = true;
      storeLib.setState((prev) => ({
        ...prev,
        listings: [house, ...prev.listings],
      }));
      storeLib.setCatalogSyncForTests({
        status: "ready",
        refreshing: false,
        error: null,
        lastLoadedAt: Date.now(),
      });
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(await screen.findByText("Редагування об'єкта")).toBeTruthy();
    expect(await screen.findByDisplayValue("Будинок після синхронізації")).toBeTruthy();
  });
});
