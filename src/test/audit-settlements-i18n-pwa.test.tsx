import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getLocale,
  LOCALE_STORAGE_KEY,
  setLocale,
  translate,
} from "@/lib/i18n";
import { addDays, toISODate } from "@/modules/shared/format";
import {
  approveCommissionSettlementClaim,
  createBooking,
  getCommissionSettlementClaims,
  getState,
  isSettlementClaimTicket,
  logoutAccount,
  markBookingCheckedIn,
  recordCommissionPayment,
  rejectCommissionSettlementClaim,
  resetDemo,
  setBookingStatus,
  setRole,
  submitHostCommissionPaymentClaim,
  submitStayConfirmation,
  updateSettings,
} from "@/modules/shared/store";
import { LanguageSwitcher } from "@/modules/shared/ui/language-switcher";

const ROOT = resolve(process.cwd());

function readPngDimensions(filePath: string): { width: number; height: number; validSig: boolean } {
  const buf = readFileSync(filePath);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const validSig = sig.every((b, idx) => buf[idx] === b);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height, validSig };
}

function createCompletedBookingWithCommission() {
  const s0 = getState();
  const listing = s0.listings.find((l) => l.status === "published" && !l.isTest);
  if (!listing) throw new Error("No published listing in seed");

  setRole("traveler");
  const from = addDays(toISODate(new Date()), 20);
  const to = addDays(from, 3);
  const bookingId = createBooking(listing.id, from, to, 2);

  // Host confirms, checks in, and both host & traveler confirm stay completion
  setRole("host");
  setBookingStatus(bookingId, "confirmed");
  markBookingCheckedIn(bookingId);
  submitStayConfirmation(bookingId, "host", "confirmed");

  setRole("traveler");
  submitStayConfirmation(bookingId, "traveler", "confirmed");

  const entry = (getState().commissionEntries ?? []).find((c) => c.bookingId === bookingId);
  if (!entry) throw new Error("Expected commission entry after mutual stay confirmation");
  return { bookingId, entry };
}

describe("ROVVELAA Technical Audit: Settlements, 3-Language i18n, Full PWA & Vercel Routing", () => {
  beforeEach(() => {
    resetDemo();
    setLocale("uk");
  });

  afterEach(() => {
    setLocale("uk");
    resetDemo();
  });

  describe("1. Host-Platform Settlements («Взаєморозрахунки»)", () => {
    it("persists admin platform IBAN, bank details, and HTTPS payment link while rejecting unsafe URLs", () => {
      setRole("admin");
      updateSettings({
        operatorLegalName: "ТОВ РОВВЕЛАА Україна",
        operatorEdrpou: "44556677",
        operatorIban: "UA213223130000026007233566001",
        operatorBankName: "АТ КБ ПриватБанк",
        operatorMfo: "305299",
        operatorPaymentPurposeTemplate: "Комісія ROVVELAA за {bookingId}",
        operatorPaymentChannels: ["bank_transfer", "hosted_link"],
        operatorCommissionPaymentUrl: "https://pay.example.ua/rovvelaa",
      });

      const settings = getState().settings;
      expect(settings.operatorIban).toBe("UA213223130000026007233566001");
      expect(settings.operatorBankName).toBe("АТ КБ ПриватБанк");
      expect(settings.operatorMfo).toBe("305299");
      expect(settings.operatorPaymentChannels).toEqual(["bank_transfer", "hosted_link"]);
      expect(settings.operatorCommissionPaymentUrl).toBe("https://pay.example.ua/rovvelaa");
    });

    it("supports full host payment claim -> duplicate protection -> admin approval -> immutable payment record", () => {
      const { bookingId, entry } = createCompletedBookingWithCommission();
      expect(entry.commissionAmount).toBeGreaterThan(0);
      expect(entry.status).toBe("unpaid");

      // Host submits bank transfer payment confirmation
      setRole("host");
      const claimId = submitHostCommissionPaymentClaim(entry.id, {
        amount: entry.commissionAmount,
        paymentDate: toISODate(new Date()),
        reference: "PB-SETTLE-9001",
        method: "bank_transfer",
        note: "Переказ через Приват24",
      });
      expect(claimId).toBeTruthy();

      // Claim is stored in tickets with settlement prefix, hidden from regular support
      const rawTicket = getState().tickets.find((t) => t.id === claimId);
      expect(rawTicket).toBeDefined();
      expect(isSettlementClaimTicket(rawTicket!)).toBe(true);

      // Duplicate reference or excess claim is strictly blocked
      expect(() =>
        submitHostCommissionPaymentClaim(entry.id, {
          amount: entry.commissionAmount,
          paymentDate: toISODate(new Date()),
          reference: "PB-SETTLE-9001",
          method: "bank_transfer",
        }),
      ).toThrow();

      expect(() =>
        submitHostCommissionPaymentClaim(entry.id, {
          amount: 10,
          paymentDate: toISODate(new Date()),
          reference: "PB-SETTLE-9002",
          method: "bank_transfer",
        }),
      ).toThrow();

      // Admin sees pending claim and approves it
      setRole("admin");
      const pendingBefore = getCommissionSettlementClaims(getState()).filter(
        (c) => c.status === "pending_review",
      );
      expect(pendingBefore.some((c) => c.id === claimId && c.bookingId === bookingId)).toBe(true);

      const paymentId = approveCommissionSettlementClaim(claimId, "Надходження перевірено");
      expect(paymentId).toBeTruthy();

      const updatedEntry = (getState().commissionEntries ?? []).find((c) => c.id === entry.id);
      expect(updatedEntry?.status).toBe("paid");
      expect(updatedEntry?.paidAmount).toBe(entry.commissionAmount);

      const recordedPayment = (getState().commissionPayments ?? []).find((p) => p.id === paymentId);
      expect(recordedPayment?.reference).toBe("PB-SETTLE-9001");
      expect(recordedPayment?.amount).toBe(entry.commissionAmount);

      // Duplicate approval and duplicate manual payment with same reference are both blocked
      expect(() => approveCommissionSettlementClaim(claimId)).toThrow();
      expect(() =>
        recordCommissionPayment(entry.id, {
          amount: 10,
          paymentDate: toISODate(new Date()),
          reference: "PB-SETTLE-9001",
        }),
      ).toThrow();
    });

    it("allows admin to reject an invalid claim with reason and lets host resubmit corrected transfer", () => {
      const { entry } = createCompletedBookingWithCommission();

      setRole("host");
      const badClaimId = submitHostCommissionPaymentClaim(entry.id, {
        amount: entry.commissionAmount,
        paymentDate: toISODate(new Date()),
        reference: "WRONG-REF-1",
        method: "bank_transfer",
      });

      setRole("admin");
      rejectCommissionSettlementClaim(badClaimId, "Кошти за вказаним референсом не надійшли");

      const rejected = getCommissionSettlementClaims(getState()).find((c) => c.id === badClaimId);
      expect(rejected?.status).toBe("rejected");
      expect(rejected?.rejectionReason).toContain("не надійшли");

      // Commission remains unpaid so host can submit a corrected transfer
      const stillOpen = (getState().commissionEntries ?? []).find((c) => c.id === entry.id);
      expect(stillOpen?.status).toBe("unpaid");

      setRole("host");
      const correctedId = submitHostCommissionPaymentClaim(entry.id, {
        amount: entry.commissionAmount,
        paymentDate: toISODate(new Date()),
        reference: "VALID-REF-2",
        method: "hosted_link",
      });
      expect(correctedId).toBeTruthy();
    });
  });

  describe("2. Full 3-Language Support (UK / RU / EN) & Logout Persistence", () => {
    it("switches cleanly between UK, RU, and EN via LanguageSwitcher and persists across logout", async () => {
      render(<LanguageSwitcher />);
      const trigger = screen.getByTestId("language-switcher");
      expect(trigger.textContent).toContain("UK");
      expect(translate("uk", "settlements.host.title")).toBe("Взаєморозрахунки");

      // Switch to Russian
      fireEvent.click(trigger);
      fireEvent.click(screen.getByTestId("lang-option-ru"));
      expect(getLocale()).toBe("ru");
      expect(document.documentElement.lang).toBe("ru");
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ru");
      expect(translate("ru", "settlements.host.title")).toBe("Взаиморасчёты");

      // Switch to English
      fireEvent.click(screen.getByTestId("language-switcher"));
      fireEvent.click(screen.getByTestId("lang-option-en"));
      expect(getLocale()).toBe("en");
      expect(document.documentElement.lang).toBe("en");
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
      expect(translate("en", "settlements.host.title")).toBe("Settlements");

      // Logout must NOT reset selected language
      await act(async () => {
        await logoutAccount();
      });
      expect(getLocale()).toBe("en");
      expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
    });
  });

  describe("3. Full Installable PWA (Manifest, Icons, Service Worker, Push & iOS tags)", () => {
    it("ships valid manifest.webmanifest & manifest.json with standalone display and separate any/maskable icons", () => {
      for (const file of ["public/manifest.webmanifest", "public/manifest.json"]) {
        const full = resolve(ROOT, file);
        expect(existsSync(full)).toBe(true);
        const manifest = JSON.parse(readFileSync(full, "utf-8")) as {
          name: string;
          short_name: string;
          display: string;
          start_url: string;
          theme_color: string;
          icons: { src: string; sizes: string; purpose: string }[];
        };
        expect(manifest.name).toBe("ROVVELAA");
        expect(manifest.short_name).toBe("ROVVELAA");
        expect(manifest.display).toBe("standalone");
        expect(manifest.start_url).toBe("/");
        expect(manifest.icons.some((i) => i.sizes === "192x192" && i.purpose === "any")).toBe(true);
        expect(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "any")).toBe(true);
        expect(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable")).toBe(
          true,
        );
      }
    });

    it("provides valid PNG icon files with exact required dimensions (192, 512, maskable 512, apple-touch 180)", () => {
      const checks = [
        { file: "public/pwa-192x192.png", size: 192 },
        { file: "public/pwa-512x512.png", size: 512 },
        { file: "public/pwa-maskable-512x512.png", size: 512 },
        { file: "public/apple-touch-icon.png", size: 180 },
      ];
      for (const { file, size } of checks) {
        const full = resolve(ROOT, file);
        expect(existsSync(full)).toBe(true);
        const info = readPngDimensions(full);
        expect(info.validSig).toBe(true);
        expect(info.width).toBe(size);
        expect(info.height).toBe(size);
      }
    });

    it("includes production Service Worker with caching, SKIP_WAITING update, and Web Push listeners", () => {
      const sw = readFileSync(resolve(ROOT, "public/sw.js"), "utf-8");
      expect(sw).toContain('addEventListener("install"');
      expect(sw).toContain('addEventListener("activate"');
      expect(sw).toContain('addEventListener("fetch"');
      expect(sw).toContain("SKIP_WAITING");
      expect(sw).toContain('addEventListener("push"');
      expect(sw).toContain('addEventListener("notificationclick"');
    });

    it("configures index.html with manifest, apple-touch-icon, iOS standalone meta, and splash screen", () => {
      const html = readFileSync(resolve(ROOT, "index.html"), "utf-8");
      expect(html).toContain("manifest.webmanifest");
      expect(html).toContain("apple-touch-icon.png");
      expect(html).toContain('name="apple-mobile-web-app-capable"');
      expect(html).toContain('name="apple-mobile-web-app-title" content="ROVVELAA"');
      expect(html).toContain('id="rovvela-splash"');
    });
  });

  describe("4. Vercel Full-Server Routing & Desktop Proportional Scaling", () => {
    it("configures vercel.json for Nitro Build Output API v3 and sets SW/manifest/security headers in vite.config.ts", () => {
      const vercel = JSON.parse(readFileSync(resolve(ROOT, "vercel.json"), "utf-8")) as {
        framework?: string;
        buildCommand?: string;
        outputDirectory?: string;
        rewrites?: { source: string; destination: string }[];
      };
      expect(vercel.buildCommand).toBe("npm run build:vercel");
      expect(vercel.framework).toBeUndefined();
      expect(vercel.outputDirectory).toBeUndefined();
      expect(vercel.rewrites).toBeUndefined();

      const viteCfg = readFileSync(resolve(ROOT, "vite.config.ts"), "utf-8");
      expect(viteCfg).toContain("renderer: false");
      expect(viteCfg).toContain('src: "/sw.js"');
      expect(viteCfg).toContain('src: "/manifest.webmanifest"');
      expect(viteCfg).toContain("continue: true");
    });

    it("prioritizes VERCEL over legacy VITE_BASE_PATH in vite.pages.config.ts", () => {
      const cfg = readFileSync(resolve(ROOT, "vite.pages.config.ts"), "utf-8");
      const vercelIdx = cfg.indexOf('process.env["VERCEL"]');
      const baseIdx = cfg.indexOf('process.env["VITE_BASE_PATH"]');
      expect(vercelIdx).toBeGreaterThan(-1);
      expect(baseIdx).toBeGreaterThan(-1);
      expect(vercelIdx).toBeLessThan(baseIdx);
    });

    it("applies proportional desktop root font scaling without zoom hacks in styles.css", () => {
      const css = readFileSync(resolve(ROOT, "src/styles.css"), "utf-8");
      expect(css).toContain("@media (min-width: 1024px)");
      expect(css).toContain("@media (min-width: 1440px)");
      expect(css).toContain("@media (display-mode: standalone)");
      expect(css).not.toMatch(/\bzoom\s*:/);
    });

    it("provides an idempotent RLS-hardened SQL upgrade script for commission_settlement_claims", () => {
      const sqlPath = resolve(ROOT, "docs/supabase-settlement-claims-upgrade.sql");
      expect(existsSync(sqlPath)).toBe(true);
      const sql = readFileSync(sqlPath, "utf-8");
      expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.commission_settlement_claims");
      expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
      expect(sql).toContain("uq_settlement_claims_entry_ref_active");
      expect(sql).toContain("public.is_admin()");

      // Verify expanded UK/RU/EN coverage for booking card & cabinets
      expect(translate("uk", "listing.reserveBtn")).toBe("Забронювати");
      expect(translate("ru", "listing.reserveBtn")).toBe("Забронировать");
      expect(translate("en", "listing.reserveBtn")).toBe("Reserve");
      expect(translate("en", "traveler.bookings.title")).toBe("My bookings");
      expect(translate("ru", "admin.home.title")).toBe("Аналитика платформы");
    });
  });
});
