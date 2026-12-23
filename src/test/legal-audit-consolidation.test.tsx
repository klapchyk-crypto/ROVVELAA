// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getCookiePreferences,
  saveCookiePreferences,
  withdrawOptionalCookieConsent,
} from "@/modules/shared/cookie-consent";
import {
  DEFAULT_LEGAL_DOCS,
  getLegalDocList,
  HOST_LEGAL_SLUGS,
  LEGACY_LEGAL_SLUG_REDIRECTS,
  parseLegalDocumentContent,
  PUBLIC_LEGAL_SLUGS,
  resolveLegalDocSlug,
} from "@/modules/shared/legal-defaults";
import {
  acceptHostLegalAgreement,
  getCurrentHostAgreementVersion,
  getState,
  resetDemo,
  setAuthSessionForTests,
  setRole,
  setState,
} from "@/modules/shared/store";
import { routeTree } from "@/routeTree.gen";

async function renderPath(path: string, setup?: () => void) {
  setup?.();
  const history = createMemoryHistory({ initialEntries: [path] });
  const router = createRouter({
    routeTree,
    history,
    trailingSlash: "never",
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  const rendered = render(<RouterProvider router={router} />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    setup?.();
  });
  return rendered;
}

describe("ROVVELA Legal Consolidation, Consent Flows & Mobile Host UX", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetDemo();
  });

  afterEach(() => {
    setAuthSessionForTests({
      authReady: true,
      uid: null,
      email: null,
      emailVerified: false,
      displayName: null,
      photoURL: null,
      isAdmin: false,
      accountRole: "traveler",
      canHost: false,
      isTester: false,
      syncing: false,
      passwordRecovery: false,
    });
    cleanup();
  });

  it("consolidates to exactly 6 canonical Ukrainian legal docs with complete section parsing and legacy redirects", () => {
    expect(DEFAULT_LEGAL_DOCS.map((d) => d.slug)).toEqual([
      "terms",
      "privacy",
      "cookies",
      "booking-rules",
      "host-terms",
      "commission-rules",
    ]);
    expect(PUBLIC_LEGAL_SLUGS).toEqual(["terms", "privacy", "cookies", "booking-rules"]);
    expect(HOST_LEGAL_SLUGS).toEqual(["host-terms", "commission-rules"]);

    for (const doc of DEFAULT_LEGAL_DOCS) {
      const parsed = parseLegalDocumentContent(doc.content);
      expect(parsed.draftNotice).toBeNull();
      expect(doc.requiresLawyerReview).toBe(true);
      expect(doc.title).not.toMatch(/ROVVELAA/i);
      expect(doc.summary).not.toMatch(/ROVVELAA/i);
      expect(doc.content).not.toMatch(/ROVVELAA|Rovella A|support@rovvela\.com|support@rovella\.com/i);
      expect(parsed.sections.length).toBeGreaterThanOrEqual(4);
      expect(parsed.sections.every((s) => s.heading.length > 3 && s.blocks.length > 0)).toBe(true);
    }

    const platformStatusClause =
      "ROVVELA є виключно інформаційною онлайн-платформою, яка забезпечує розміщення пропозицій житла та зв’язок між власниками житла і мандрівниками. ROVVELA не є стороною фінансових взаєморозрахунків між власником і мандрівником, не приймає оплату за проживання та не несе відповідальності за такі взаєморозрахунки, їх своєчасність, повернення коштів або фінансові спори між сторонами.";
    const hostCommissionClause =
      "Власник житла має самостійне зобов’язання перед ROVVELA зі сплати комісії платформи. Розмір комісії визначається платформою відповідно до встановлених нею правил та умов для власників.";

    const bySlug = Object.fromEntries(DEFAULT_LEGAL_DOCS.map((d) => [d.slug, d]));
    expect(bySlug["terms"]?.content).toContain(platformStatusClause);
    expect(bySlug["terms"]?.content).toContain(hostCommissionClause);
    expect(bySlug["terms"]?.content).toMatch(/не розглядає, не адмініструє і не вирішує жодних спорів між мандрівником і власником/i);
    expect(bySlug["booking-rules"]?.content).toContain(platformStatusClause);
    expect(bySlug["booking-rules"]?.content).toMatch(/НЕ розглядає і НЕ вирішує жодних спорів між мандрівником і власником/i);
    expect(bySlug["host-terms"]?.content).toContain(platformStatusClause);
    expect(bySlug["host-terms"]?.content).toContain(hostCommissionClause);
    expect(bySlug["host-terms"]?.content).toMatch(/не розглядає і не вирішує жодних спорів між Власником і мандрівником/i);
    expect(bySlug["commission-rules"]?.content).toContain(platformStatusClause);
    expect(bySlug["commission-rules"]?.content).toContain(hostCommissionClause);
    expect(bySlug["commission-rules"]?.content).toMatch(/не розглядає і не вирішує жодних спорів між власником і мандрівником/i);

    // Stale v1.0-draft Supabase seeded rows ("ROVVELA Legal Template" with legacy escrow/dispute text)
    // must automatically upgrade to the canonical pure-informational-platform v3.0/v4.0 documents.
    const legacySupabaseRows = DEFAULT_LEGAL_DOCS.map((d) => ({
      ...d,
      version: "1.0-draft",
      updatedBy: "ROVVELA Legal Template",
      content: "Старий шаблон: Комісія утримується із загальної суми бронювання, медіації Платформи.",
    }));
    const upgraded = getLegalDocList(legacySupabaseRows);
    const upgradedTerms = upgraded.find((d) => d.slug === "terms");
    const upgradedCommission = upgraded.find((d) => d.slug === "commission-rules");
    expect(upgradedTerms?.version).toBe("3.0");
    expect(upgradedTerms?.content).toContain(platformStatusClause);
    expect(upgradedTerms?.content).not.toMatch(/медіації Платформи/i);
    expect(upgradedCommission?.version).toBe("4.0");
    expect(upgradedCommission?.content).toContain(hostCommissionClause);
    expect(upgradedCommission?.content).not.toMatch(/Комісія утримується із загальної суми/i);

    // Legacy & alias slugs resolve seamlessly without 404
    for (const [legacy, target] of Object.entries(LEGACY_LEGAL_SLUG_REDIRECTS)) {
      expect(resolveLegalDocSlug(legacy)).toBe(target);
    }
    expect(resolveLegalDocSlug("nonexistent-slug")).toBeNull();
  });

  it("manages cookie preferences honestly with opt-in and withdrawal clearing optional local storage", () => {
    window.localStorage.setItem("rovvela_recently_viewed", JSON.stringify(["l-1"]));
    saveCookiePreferences({ functional: true });
    expect(getCookiePreferences().necessary).toBe(true);
    expect(getCookiePreferences().functional).toBe(true);
    expect(getCookiePreferences().marketing).toBe(false);
    expect(getCookiePreferences().decided).toBe(true);

    withdrawOptionalCookieConsent();
    expect(getCookiePreferences().functional).toBe(false);
    expect(window.localStorage.getItem("rovvela_recently_viewed")).toBeNull();
  });

  it("keeps host commission documents hidden by default on /legal for travelers while rendering legacy redirects cleanly", async () => {
    setRole("traveler");
    const indexView = await renderPath("/legal");
    expect(await screen.findByText("Умови використання платформи ROVVELA")).toBeTruthy();
    expect(screen.getByText("Політика конфіденційності")).toBeTruthy();
    expect(screen.getByText("Політика використання файлів Cookie")).toBeTruthy();
    expect(screen.getByText("Правила бронювання, скасування та проживання")).toBeTruthy();
    // Host-only commission policy is not shown in traveler default view
    expect(screen.queryByText("Політика комісії та взаєморозрахунків")).toBeNull();
    // No visible draft / lawyer review notice on public legal index
    expect(screen.queryByTestId("legal-draft-notice")).toBeNull();
    expect(screen.queryByText(/перевірці ліцензованим юристом/i)).toBeNull();
    expect(screen.queryByText(/Примітка про статус редакції/i)).toBeNull();
    indexView.unmount();

    // Opening legacy /legal/public-offer resolves transparently to terms with redirect notice,
    // unified ROVVELA, 2026 footer, rovvela@gmail.com email, and no visible draft banner
    const legacyView = await renderPath("/legal/public-offer");
    expect(await screen.findByTestId("legal-reader-terms")).toBeTruthy();
    expect(screen.getByText(/public-offer/)).toBeTruthy();
    expect(screen.queryByTestId("legal-doc-draft-banner")).toBeNull();
    expect(screen.queryByText(/ПРОЄКТ РЕДАКЦІЇ/i)).toBeNull();
    const footer = screen.getByTestId("legal-doc-footer");
    expect(footer.textContent).toContain("ROVVELA, 2026");
    expect(footer.textContent).toContain("Редакція 2.0, грудень 2026 року");
    expect(screen.getAllByText("rovvela@gmail.com").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.queryByText(/support@rovvela\.com|support@rovella\.com|admin\.rovella@gmail\.com|admin\.rovela@gmail\.com/i),
    ).toBeNull();
    legacyView.unmount();
  });

  it("renders interactive Cookie preferences directly on /legal/cookies", async () => {
    setRole("traveler");
    const view = await renderPath("/legal/cookies");
    expect(await screen.findByTestId("legal-reader-cookies")).toBeTruthy();
    const toggle = screen.getByRole("checkbox", {
      name: /опціональні функціональні налаштування Cookie/i,
    }) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole("button", { name: /Зберегти налаштування/i }));
    expect(getCookiePreferences().functional).toBe(true);
    view.unmount();
  });

  it("renders dedicated mobile-friendly Host Documents Center inside /host/documents with document switching", async () => {
    const host = getState().users.find((u) => u.role === "host")!;
    const view = await renderPath("/host/documents", () => {
      setRole("host");
      setState((prev) => ({ ...prev, role: "host", currentUserId: host.id }));
      setAuthSessionForTests({
        authReady: true,
        uid: host.uid ?? host.id,
        email: host.email,
        emailVerified: true,
        displayName: host.name,
        photoURL: null,
        isAdmin: false,
        accountRole: "host",
        canHost: true,
        isTester: false,
        dbSeeded: true,
        syncing: false,
        passwordRecovery: false,
      });
      acceptHostLegalAgreement(getCurrentHostAgreementVersion(getState()));
    });
    expect(await screen.findByTestId("host-documents-center")).toBeTruthy();
    expect(screen.getByTestId("legal-reader-host-terms")).toBeTruthy();

    // Switch to commission-rules inside Host Cabinet without leaving HostLayout
    const commissionBtn = screen.getByRole("button", { name: /Комісія та розрахунки/i });
    fireEvent.click(commissionBtn);
    expect(await screen.findByTestId("legal-reader-commission-rules")).toBeTruthy();
    expect(screen.getByText(/пакетним \(batch\) платежем/i)).toBeTruthy();
    expect(screen.queryByTestId("legal-doc-draft-banner")).toBeNull();
    expect(screen.getByTestId("legal-doc-footer").textContent).toContain("ROVVELA, 2026");
    expect(screen.getByTestId("legal-doc-footer").textContent).toContain("Редакція 2.0, грудень 2026 року");
    expect(screen.getAllByText("rovvela@gmail.com").length).toBeGreaterThanOrEqual(1);

    // Ensure host user record was not mutated destructively
    expect(getState().users.some((u) => u.role === "host")).toBe(true);
    view.unmount();
  });

  it("keeps all registration checkboxes unchecked by default on /login including optional marketing consent", async () => {
    const view = await renderPath("/login");
    const regTab = await screen.findByRole("button", { name: /^Реєстрація$/i });
    fireEvent.click(regTab);
    const checkboxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(checkboxes.length).toBeGreaterThanOrEqual(3);
    expect(checkboxes.every((cb) => cb.checked === false)).toBe(true);
    view.unmount();
  });
});
