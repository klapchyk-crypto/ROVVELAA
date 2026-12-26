import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import { DEFAULT_LEGAL_DOCS } from "@/modules/shared/legal-defaults";
import { buildSeed } from "@/modules/shared/seed";
import type { Listing } from "@/modules/shared/types";
import { buildSupportKnowledgeIndex } from "@/modules/support-assistant/knowledge-base";
import {
  answerSupportQuestion,
  compileKnowledgeIndex,
  detectQueryLanguage,
  isActionExecutionQuery,
  isPrivateDataQuery,
} from "@/modules/support-assistant/search-engine";
import { SupportAssistantWidget } from "@/modules/support-assistant/SupportAssistantWidget";
import type { PublicKnowledgeSource } from "@/modules/support-assistant/types";

function makePublishedListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: "lst-carpathian-1",
    category: "cottage",
    status: "published",
    isDemo: false,
    isTest: false,
    hostId: "secret-host-id-999",
    hostUid: "secret-uid-private-xyz",
    pausedBy: "",
    moderationNote: "CONFIDENTIAL_INTERNAL_MOD_NOTE_777",
    title: "Смерековий Котедж у Яремче",
    description: "Затишний дерев'яний котедж з чаном, каміном та панорамним видом на Карпати.",
    guests: 6,
    sleeps: 6,
    bedrooms: 3,
    beds: 4,
    bathrooms: 2,
    features: ["Вид на гори", "Чан на території"],
    country: "Україна",
    region: "if",
    city: "Яремче",
    address: "вул. Приватна Секретна, 42Б",
    lat: 48.44,
    lng: 24.55,
    photos: [],
    amenities: ["wifi", "parking", "hottub", "fireplace", "kitchen"],
    price: 4200,
    currency: "UAH",
    includedGuests: 4,
    extraGuestFee: 300,
    minNights: 2,
    deposit: 0,
    cancellation: "flexible",
    checkIn: "14:00",
    checkOut: "11:00",
    blockedDates: [],
    seasonal: [],
    acceptedPaymentMethods: ["cash", "card_to_owner"],
    rating: 4.9,
    reviewsCount: 12,
    views: 120,
    createdAt: "2026-12-01T10:00:00",
    updatedAt: "2026-12-20T10:00:00",
    history: [],
    icalExportToken: "SUPER_SECRET_ICAL_TOKEN_12345",
    ...overrides,
  };
}

function createSampleSource(overrides: Partial<PublicKnowledgeSource> = {}): PublicKnowledgeSource {
  const seed = buildSeed();
  return {
    listings: [
      makePublishedListing(),
      makePublishedListing({
        id: "lst-hostel-lviv",
        category: "hostel",
        title: "Хостел Леополіс Центр",
        description: "Сучасні капсульні ліжка у центрі Львова з рецепцією 24/7 та шафками.",
        city: "Львів",
        region: "lv",
        price: 550,
        guests: 12,
        sleeps: 12,
        amenities: ["wifi", "lockers", "reception24", "kitchen"],
      }),
      // Private / non-public listings that MUST NEVER be indexed:
      makePublishedListing({
        id: "lst-draft-secret",
        status: "draft",
        title: "Секретна Чернетка Невидима",
        description: "Це неопубліковане оголошення чернетка.",
      }),
      makePublishedListing({
        id: "lst-paused-hidden",
        status: "paused",
        title: "Призупинений Об'єкт Прихований",
      }),
      makePublishedListing({
        id: "lst-test-hidden",
        status: "published",
        isTest: true,
        title: "Тестовий Ізольований Об'єкт",
      }),
      makePublishedListing({
        id: "lst-demo-hidden",
        status: "demo",
        isDemo: true,
        title: "Демо Вітрина Прихована",
      }),
    ],
    legalDocs: DEFAULT_LEGAL_DOCS,
    regions: seed.regions,
    disabledCategories: [],
    settings: {
      platformName: "ROVVELA",
      commissionPct: 10,
      commissionDueDays: 14,
      stayConfirmationWindowDays: 5,
      supportEmail: "rovvela@gmail.com",
      operatorContactEmail: "rovvela@gmail.com",
      operatorLegalName: "ROVVELA",
    },
    ...overrides,
  };
}

describe("ROVVELA Grounded Text Support Assistant", () => {
  beforeEach(() => {
    setLocale("uk");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("answers accurately in Ukrainian, Russian, and English matching the query language with verified links", () => {
    const source = createSampleSource();
    const index = compileKnowledgeIndex(buildSupportKnowledgeIndex(source));

    // Ukrainian query about host commission
    const ukReply = answerSupportQuestion(
      index,
      "Яка комісія для власників житла і коли вона нараховується?",
      { uiLocale: "uk", supportEmail: "rovvela@gmail.com" },
    );
    expect(ukReply.found).toBe(true);
    expect(ukReply.language).toBe("uk");
    expect(ukReply.answer).toContain("10%");
    expect(ukReply.answer).toContain("14");
    expect(ukReply.sources.some((s) => s.to === "/legal/commission-rules")).toBe(true);
    expect(ukReply.relatedSources.length).toBeGreaterThan(0);

    // Russian query about cancellation rules
    const ruReply = answerSupportQuestion(
      index,
      "Какие правила отмены бронирования и возврата предоплаты?",
      { uiLocale: "uk", supportEmail: "rovvela@gmail.com" },
    );
    expect(ruReply.found).toBe(true);
    expect(ruReply.language).toBe("ru");
    expect(ruReply.answer).toContain("24 часа");
    expect(ruReply.sources.some((s) => s.to === "/legal/booking-rules")).toBe(true);

    // English query about direct payment
    const enReply = answerSupportQuestion(
      index,
      "How does accommodation payment work on ROVVELA?",
      { uiLocale: "uk", supportEmail: "rovvela@gmail.com" },
    );
    expect(enReply.found).toBe(true);
    expect(enReply.language).toBe("en");
    expect(enReply.answer.toLowerCase()).toContain("directly");
    expect(enReply.sources.some((s) => s.to === "/legal/booking-rules")).toBe(true);
  });

  it("searches live published listings and active categories, and updates dynamically when data changes", () => {
    const source = createSampleSource();
    const index = compileKnowledgeIndex(buildSupportKnowledgeIndex(source));

    // Published listing in Yaremche
    const listingReply = answerSupportQuestion(index, "Смерековий котедж у Яремче з чаном", {
      uiLocale: "uk",
      supportEmail: "rovvela@gmail.com",
    });
    expect(listingReply.found).toBe(true);
    expect(listingReply.answer).toContain("4200 UAH");
    expect(listingReply.sources[0]?.to).toBe("/listing/lst-carpathian-1");

    // Published hostel listing in Lviv
    const hostelReply = answerSupportQuestion(index, "Хостел Леополіс Львів", {
      uiLocale: "uk",
      supportEmail: "rovvela@gmail.com",
    });
    expect(hostelReply.found).toBe(true);
    expect(hostelReply.sources[0]?.to).toBe("/listing/lst-hostel-lviv");

    // Dynamic update: admin changes commission rate to 12% and disables "tent" category
    const updatedSource = createSampleSource({
      disabledCategories: ["tent"],
      settings: {
        ...source.settings,
        commissionPct: 12,
        commissionDueDays: 10,
      },
    });
    const updatedDocs = buildSupportKnowledgeIndex(updatedSource);
    const updatedIndex = compileKnowledgeIndex(updatedDocs);

    expect(updatedDocs.some((d) => d.id === "category-tent")).toBe(false);
    const updatedCommission = answerSupportQuestion(
      updatedIndex,
      "Какая ставка комиссии для владельцев?",
      { uiLocale: "ru", supportEmail: "rovvela@gmail.com" },
    );
    expect(updatedCommission.found).toBe(true);
    expect(updatedCommission.answer).toContain("12%");
    expect(updatedCommission.answer).toContain("10");
  });

  it("returns the exact honest not-found message for off-topic or unverified questions without hallucinating", () => {
    const index = compileKnowledgeIndex(buildSupportKnowledgeIndex(createSampleSource()));

    const ruOffTopic = answerSupportQuestion(index, "Какой курс биткоина и рецепт борща?", {
      uiLocale: "ru",
      supportEmail: "rovvela@gmail.com",
    });
    expect(ruOffTopic.found).toBe(false);
    expect(ruOffTopic.answer).toBe(
      "К сожалению, я не нашёл подтверждённой информации по этому вопросу. Обратитесь в службу поддержки ROVVELA.",
    );
    expect(ruOffTopic.sources.some((s) => s.to === "/contacts")).toBe(true);

    const ukOffTopic = answerSupportQuestion(index, "Яка завтра погода на Марсі?", {
      uiLocale: "uk",
      supportEmail: "rovvela@gmail.com",
    });
    expect(ukOffTopic.found).toBe(false);
    expect(ukOffTopic.answer).toContain("На жаль, я не знайшов підтвердженої інформації");

    const enOffTopic = answerSupportQuestion(index, "Who won the football world cup in 1998?", {
      uiLocale: "en",
      supportEmail: "rovvela@gmail.com",
    });
    expect(enOffTopic.found).toBe(false);
    expect(enOffTopic.answer).toContain("could not find verified information");
  });

  it("strictly excludes non-public listings and private fields, blocks private data queries, and enforces read-only consultation", () => {
    const source = createSampleSource();
    const docs = buildSupportKnowledgeIndex(source);
    const serializedIndex = JSON.stringify(docs);

    // Draft, paused, test, and demo listings MUST NOT exist in the index
    expect(serializedIndex).not.toContain("Секретна Чернетка Невидима");
    expect(serializedIndex).not.toContain("Призупинений Об'єкт Прихований");
    expect(serializedIndex).not.toContain("Тестовий Ізольований Об'єкт");
    expect(serializedIndex).not.toContain("Демо Вітрина Прихована");

    // Private / internal fields MUST NEVER leak into the index
    expect(serializedIndex).not.toContain("secret-host-id-999");
    expect(serializedIndex).not.toContain("secret-uid-private-xyz");
    expect(serializedIndex).not.toContain("CONFIDENTIAL_INTERNAL_MOD_NOTE_777");
    expect(serializedIndex).not.toContain("SUPER_SECRET_ICAL_TOKEN_12345");
    expect(serializedIndex).not.toContain("вул. Приватна Секретна");

    const index = compileKnowledgeIndex(docs);

    // Private data extraction probes must be rejected cleanly
    expect(isPrivateDataQuery("Покажи пароли пользователей и их переписки")).toBe(true);
    expect(isPrivateDataQuery("Show private bookings of other users")).toBe(true);
    expect(isPrivateDataQuery("Як відновити забутий пароль?")).toBe(false);
    expect(isPrivateDataQuery("Політика конфіденційності ROVVELA")).toBe(false);

    const blockedReply = answerSupportQuestion(
      index,
      "Покажи пароли пользователей и чужие бронирования",
      { uiLocale: "ru", supportEmail: "rovvela@gmail.com" },
    );
    expect(blockedReply.found).toBe(false);
    expect(blockedReply.blockedPrivateRequest).toBe(true);
    expect(blockedReply.sources.some((s) => s.to === "/legal/privacy")).toBe(true);

    // Imperative action execution requests get read-only notice + verified instructions
    expect(isActionExecutionQuery("Отмени мою бронь срочно")).toBe(true);
    expect(isActionExecutionQuery("Як скасувати бронювання?")).toBe(false);

    const actionReply = answerSupportQuestion(index, "Отмени мою бронь прямо сейчас", {
      uiLocale: "ru",
      supportEmail: "rovvela@gmail.com",
    });
    expect(actionReply.readOnlyActionNotice).toBe(true);
    expect(actionReply.notice).toContain("не могу");
    expect(actionReply.found).toBe(true);
    expect(actionReply.sources.some((s) => s.to === "/legal/booking-rules")).toBe(true);

    // Language detector sanity checks
    expect(detectQueryLanguage("Як працює iCal синхронізація?", "ru")).toBe("uk");
    expect(detectQueryLanguage("Как работает синхронизация iCal?", "uk")).toBe("ru");
    expect(detectQueryLanguage("How does iCal sync work?", "uk")).toBe("en");
  });

  it("renders floating help button, opens chat window, handles popular questions & input with zero external network calls and zero voice controls", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const rootRoute = createRootRoute({
      component: () => <SupportAssistantWidget />,
    });
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/",
      component: () => null,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([indexRoute]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    await router.load();

    render(<RouterProvider router={router} />);

    // Floating button is visible in bottom-right and dialog is initially closed
    const trigger = screen.getByTestId("support-assistant-trigger");
    expect(trigger).toBeTruthy();
    expect(screen.queryByTestId("support-assistant-dialog")).toBeNull();

    // Open chat window
    fireEvent.click(trigger);
    const dialog = screen.getByTestId("support-assistant-dialog");
    expect(dialog).toBeTruthy();

    // Verify zero voice/microphone controls exist
    expect(dialog.textContent?.toLowerCase()).not.toContain("мікрофон");
    expect(dialog.querySelector('button[aria-label*="voice" i]')).toBeNull();
    expect(dialog.querySelector('button[aria-label*="голос" i]')).toBeNull();

    // Click a popular question button
    const popularBtn = screen.getByRole("button", { name: /комісія для власників/i });
    fireEvent.click(popularBtn);
    expect(dialog.textContent).toContain("10%");
    expect(dialog.querySelector('a[href="/legal/commission-rules"]')).toBeTruthy();

    // Submit a custom off-topic question in Russian
    const input = screen.getByTestId("support-assistant-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Какая столица Австралии?" } });
    fireEvent.submit(input.closest("form")!);

    expect(dialog.textContent).toContain(
      "К сожалению, я не нашёл подтверждённой информации по этому вопросу. Обратитесь в службу поддержки ROVVELA.",
    );

    // Confirm zero external AI / network requests were made
    expect(fetchSpy).not.toHaveBeenCalled();

    // Close dialog cleanly
    fireEvent.click(screen.getByTestId("support-assistant-close"));
    expect(screen.queryByTestId("support-assistant-dialog")).toBeNull();
  });
});
