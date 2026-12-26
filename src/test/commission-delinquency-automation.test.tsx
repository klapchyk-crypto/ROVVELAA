import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AdminAuditPage, AdminCommissionsPage } from "@/cabinets/admin/AdminFinanceDisputesAndSystem";
import { addDays, toISODate } from "@/modules/shared/format";
import {
  adjustCommissionEntry,
  approveCommissionSettlementClaim,
  createBooking,
  getCommissionDelinquencyStages,
  getState,
  recordCommissionPayment,
  resetDemo,
  runStayAndCommissionAutomation,
  setHostBookingRestriction,
  setRole,
  setState,
  submitCombinedCommissionPaymentClaim,
  submitStayConfirmation,
} from "@/modules/shared/store";

function setupCleanHostWithConfirmedStay() {
  const host = getState().users.find((u) => u.role === "host")!;
  const listing = getState().listings.find((l) => l.status === "published" && l.hostId === host.id)!;
  setState((s) => ({
    ...s,
    listings: s.listings.map((l) => (l.id === listing.id ? { ...l, blockedDates: [] } : l)),
    commissionEntries: (s.commissionEntries ?? []).filter((c) => c.hostId !== host.id),
    notifications: (s.notifications ?? []).filter((n) => n.userId !== host.id),
    users: s.users.map((u) =>
      u.id === host.id
        ? { ...u, newBookingsRestricted: false, restrictionReason: undefined, restrictedAt: undefined }
        : u,
    ),
  }));
  const today = toISODate(new Date());
  return { host, listing, today };
}

describe("Commission Delinquency Automation, Financial Safety & Mobile Audit/Support Logs", () => {
  beforeEach(() => {
    resetDemo();
  });

  it("executes multi-stage overdue reminders -> warnings -> automatic restriction -> audit logging with zero duplicates", () => {
    const { host, listing, today } = setupCleanHostWithConfirmedStay();

    const stages = getCommissionDelinquencyStages(14);
    expect(stages).toEqual({
      restrictDays: 14,
      stage1OverdueDay: 1,
      stage2WarningDay: 7,
      stage3FinalWarningDay: 13,
    });

    // Create booking 1 (will complete and accrue commission) and booking 2 (future confirmed stay)
    setRole("traveler");
    const b1 = createBooking(listing.id, addDays(today, 5), addDays(today, 8), 2);
    const futureConfirmed = createBooking(listing.id, addDays(today, 70), addDays(today, 73), 2);

    setRole("host");
    submitStayConfirmation(b1, "host", "confirmed", { referenceDate: addDays(today, 8) });
    const entry = (getState().commissionEntries ?? []).find((c) => c.bookingId === b1)!;
    expect(entry).toBeTruthy();
    const originalAmount = entry.commissionAmount;

    // 1. Pre-due reminder (2 days before dueAt)
    const preDue = runStayAndCommissionAutomation(addDays(entry.dueAt, -2));
    expect(preDue.commissionReminders).toBe(1);
    expect(preDue.hostsRestricted).toBe(0);
    expect(
      getState().notifications.some(
        (n) => n.userId === host.id && n.event === "commission_due_reminder" && n.bookingId === b1,
      ),
    ).toBe(true);

    // 2. Stage 1 — Day 1 overdue: marks overdue, sends stage 1 notice, logs audit, does NOT restrict yet
    const day1 = runStayAndCommissionAutomation(addDays(entry.dueAt, 1));
    expect(day1.markedOverdue).toBe(1);
    expect(day1.overdueNotices).toBe(1);
    expect(day1.overdueWarnings).toBe(0);
    expect(day1.hostsRestricted).toBe(0);
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(false);
    expect(
      getState().audit.some((a) => a.action.includes("етап 1") && a.target.includes(b1)),
    ).toBe(true);

    // 3. Stage 2 — Day 7 overdue: sends repeated warning, logs audit, still NOT restricted
    const day7 = runStayAndCommissionAutomation(addDays(entry.dueAt, 7));
    expect(day7.overdueNotices).toBe(0);
    expect(day7.overdueWarnings).toBe(1);
    expect(day7.hostsRestricted).toBe(0);
    expect(
      getState().notifications.some(
        (n) => n.userId === host.id && n.event === "commission_overdue_warning" && n.bookingId === b1,
      ),
    ).toBe(true);
    expect(
      getState().audit.some((a) => a.action.includes("етап 2") && a.target.includes(b1)),
    ).toBe(true);

    // 4. Stage 3 — Day 13 overdue (1 day before restriction): sends final warning, logs audit
    const day13 = runStayAndCommissionAutomation(addDays(entry.dueAt, 13));
    expect(day13.overdueWarnings).toBe(1);
    expect(day13.hostsRestricted).toBe(0);
    expect(
      getState().notifications.some(
        (n) =>
          n.userId === host.id &&
          n.event === "commission_overdue_final_warning" &&
          n.bookingId === b1,
      ),
    ).toBe(true);
    expect(
      getState().audit.some((a) => a.action.includes("етап 3") && a.target.includes(b1)),
    ).toBe(true);

    // Idempotency check on Day 13: repeat run sends zero duplicate notices/warnings
    const day13Repeat = runStayAndCommissionAutomation(addDays(entry.dueAt, 13));
    expect(day13Repeat.overdueNotices).toBe(0);
    expect(day13Repeat.overdueWarnings).toBe(0);
    expect(day13Repeat.hostsRestricted).toBe(0);

    // 5. Stage 4 — Day 14 overdue: automatically restricts NEW bookings, preserves existing confirmed booking, logs audit
    const day14 = runStayAndCommissionAutomation(addDays(entry.dueAt, 14));
    expect(day14.hostsRestricted).toBe(1);
    const restrictedHost = getState().users.find((u) => u.id === host.id)!;
    expect(restrictedHost.newBookingsRestricted).toBe(true);
    expect(restrictedHost.restrictionReason).toContain("прострочення комісії");
    expect(
      getState().notifications.some(
        (n) => n.userId === host.id && n.event === "host_bookings_restricted",
      ),
    ).toBe(true);
    expect(
      getState().audit.some((a) =>
        a.action.includes("Автоматично обмежено прийом нових бронювань"),
      ),
    ).toBe(true);

    // Existing confirmed booking stays confirmed; NEW bookings are blocked
    expect(getState().bookings.find((b) => b.id === futureConfirmed)?.status).toBe("confirmed");
    setRole("traveler");
    expect(() =>
      createBooking(listing.id, addDays(today, 90), addDays(today, 92), 2),
    ).toThrow(/обмежено через прострочену комісію/);

    // Financial safety invariant: automation NEVER mutated commission amount, paidAmount, or waived/paid status
    const afterEntry = (getState().commissionEntries ?? []).find((c) => c.id === entry.id)!;
    expect(afterEntry.commissionAmount).toBe(originalAmount);
    expect(afterEntry.paidAmount).toBe(0);
    expect(afterEntry.status).toBe("overdue");
    expect((afterEntry.remindersCount ?? 0)).toBeGreaterThanOrEqual(4);
  });

  it("automatically lifts restriction after confirmed payment (not after partial payment) and restores booking ability with audit log", () => {
    const { host, listing, today } = setupCleanHostWithConfirmedStay();

    setRole("traveler");
    const b1 = createBooking(listing.id, addDays(today, 4), addDays(today, 7), 2);
    setRole("host");
    submitStayConfirmation(b1, "host", "confirmed", { referenceDate: addDays(today, 7) });
    const entry = (getState().commissionEntries ?? []).find((c) => c.bookingId === b1)!;

    // Trigger automatic restriction at +15 days past due
    runStayAndCommissionAutomation(addDays(entry.dueAt, 15));
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(true);

    // Partial confirmed payment -> restriction MUST remain active!
    setRole("admin");
    const firstPart = Math.floor(entry.commissionAmount / 2);
    const secondPart = entry.commissionAmount - firstPart;
    recordCommissionPayment(entry.id, {
      amount: firstPart,
      paymentDate: today,
      reference: "PB-AUTO-PART-1",
      note: "Частковий переказ",
    });
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(true);

    // Remaining confirmed payment -> restriction MUST lift AUTOMATICALLY!
    recordCommissionPayment(entry.id, {
      amount: secondPart,
      paymentDate: today,
      reference: "PB-AUTO-PART-2",
      note: "Повне погашення",
    });

    const restoredHost = getState().users.find((u) => u.id === host.id)!;
    expect(restoredHost.newBookingsRestricted).toBe(false);
    expect(restoredHost.restrictionReason).toBeUndefined();
    expect(
      getState().notifications.some(
        (n) => n.userId === host.id && n.event === "host_bookings_restored",
      ),
    ).toBe(true);
    expect(
      getState().audit.some((a) =>
        a.action.includes("Автоматично знято обмеження нових бронювань після підтвердження оплати"),
      ),
    ).toBe(true);

    // Traveler can book this host again immediately without manual admin intervention
    setRole("traveler");
    const newBid = createBooking(listing.id, addDays(today, 85), addDays(today, 87), 2);
    expect(getState().bookings.find((b) => b.id === newBid)?.status).toBe("confirmed");
  });

  it("automatically lifts restriction when admin approves a batch settlement claim covering all overdue debt, and never lifts unrelated moderation bans", () => {
    const { host, listing, today } = setupCleanHostWithConfirmedStay();

    setRole("traveler");
    const b1 = createBooking(listing.id, addDays(today, 2), addDays(today, 4), 2);
    const b2 = createBooking(listing.id, addDays(today, 5), addDays(today, 7), 2);
    setRole("host");
    submitStayConfirmation(b1, "host", "confirmed", { referenceDate: addDays(today, 4) });
    submitStayConfirmation(b2, "host", "confirmed", { referenceDate: addDays(today, 7) });
    const entries = (getState().commissionEntries ?? []).filter(
      (c) => c.bookingId === b1 || c.bookingId === b2,
    );
    expect(entries).toHaveLength(2);
    const latestDue = entries.map((e) => e.dueAt).sort().at(-1)!;

    // Auto-restrict host after overdue grace period
    runStayAndCommissionAutomation(addDays(latestDue, 16));
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(true);

    // Host submits batch settlement claim covering both overdue entries
    setRole("host");
    const claimId = submitCombinedCommissionPaymentClaim({
      method: "bank_transfer",
      paymentDate: today,
      reference: "BATCH-SETTLE-2026",
      note: "Повна оплата двох прострочених комісій",
    });
    expect(claimId).toBeTruthy();

    // Still restricted while pending admin confirmation!
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(true);

    // Admin confirms batch payment -> both entries paid & restriction lifted automatically
    setRole("admin");
    approveCommissionSettlementClaim(claimId, "Підтверджено за банківською випискою");
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(false);

    // Non-commission moderation restriction must NOT be auto-lifted when paying a commission
    setHostBookingRestriction(host.id, true, "Тимчасове блокування за порушення правил безпеки");
    setRole("traveler");
    // Temporarily verify unrelated ban stays intact even after automation run with 0 debt
    const afterModRun = runStayAndCommissionAutomation(addDays(latestDue, 20));
    expect(afterModRun.hostsRestored).toBe(0);
    expect(getState().users.find((u) => u.id === host.id)?.newBookingsRestricted).toBe(true);
  });

  it("enforces financial safety on manual adjustments: mandatory reason, immutable adjustmentHistory, and blocks reducing below confirmed paidAmount", () => {
    const { listing, today } = setupCleanHostWithConfirmedStay();

    setRole("traveler");
    const b1 = createBooking(listing.id, addDays(today, 3), addDays(today, 6), 2);
    setRole("host");
    submitStayConfirmation(b1, "host", "confirmed", { referenceDate: addDays(today, 6) });
    const entry = (getState().commissionEntries ?? []).find((c) => c.bookingId === b1)!;
    const orig = entry.commissionAmount;

    setRole("admin");
    // Empty or short reason rejected
    expect(() => adjustCommissionEntry(entry.id, orig - 50, "")).toThrow(/обов'язково вкажіть причину/);
    expect(() => adjustCommissionEntry(entry.id, orig - 50, "1234")).toThrow(/обов'язково вкажіть причину/);

    // Valid manual adjustment preserves history & does NOT mark as "paid"
    const adjusted = Math.max(200, orig - 100);
    adjustCommissionEntry(entry.id, adjusted, "Перерахунок за фактичну кількість ночей");
    let updated = (getState().commissionEntries ?? []).find((c) => c.id === entry.id)!;
    expect(updated.commissionAmount).toBe(adjusted);
    expect(updated.status).not.toBe("paid");
    expect(updated.adjustmentHistory).toHaveLength(1);
    expect(updated.adjustmentHistory?.[0]?.previousAmount).toBe(orig);
    expect(updated.adjustmentHistory?.[0]?.newAmount).toBe(adjusted);
    expect(updated.adjustmentHistory?.[0]?.reason).toBe("Перерахунок за фактичну кількість ночей");

    // Record partial confirmed payment, then try lowering commission below paidAmount -> rejected!
    const paidPart = Math.min(150, adjusted - 20);
    recordCommissionPayment(entry.id, {
      amount: paidPart,
      paymentDate: today,
      reference: "PB-PART-GUARD",
    });
    expect(() =>
      adjustCommissionEntry(entry.id, paidPart - 10, "Спроба занизити нижче вже сплаченої суми"),
    ).toThrow(/не може бути меншою за вже підтверджену оплату/);

    // Second adjustment appends to history without erasing the first record
    adjustCommissionEntry(entry.id, adjusted - 10, "Додаткова узгоджена знижка після перевірки");
    updated = (getState().commissionEntries ?? []).find((c) => c.id === entry.id)!;
    expect(updated.adjustmentHistory).toHaveLength(2);
    expect(updated.adjustmentHistory?.[0]?.previousAmount).toBe(adjusted);
    expect(updated.adjustmentHistory?.[0]?.newAmount).toBe(adjusted - 10);
  });

  it("renders Support & Audit logs with mobile-safe non-overflow layout classes and renders delinquency schedule in Commissions tab", () => {
    setRole("admin");
    setState((s) => ({
      ...s,
      tickets: [
        {
          id: "tk-long-mobile-1",
          userId: "u-traveler-1",
          from: "traveler",
          subject:
            "ДужеДовгаТемаЗверненняБезПробілів_https://rovvela.com/control/support?booking=RV-2026-999999999999",
          status: "open",
          updatedAt: new Date().toISOString(),
          messages: [
            {
              from: "user",
              text: "Повідомлення з довгим референсом UA213223130000026007233566001_SUPER_LONG_TOKEN_WITHOUT_SPACES",
              at: new Date().toISOString(),
            },
          ],
        },
        ...s.tickets,
      ],
      audit: [
        {
          id: "au-long-mobile-1",
          at: new Date().toISOString(),
          actor: "Автоматизація ROVVELA",
          action: "Автоматично обмежено прийом нових бронювань через прострочену комісію",
          target:
            "very.long.host.email.address@example-domain.com · RV-BOOKING-2026-LONG-ID-0000000001 (причина: прострочення понад 14 дн.)",
          result: "success",
        },
        ...s.audit,
      ],
    }));

    const { unmount } = render(<AdminAuditPage />);
    const grid = screen.getByTestId("admin-audit-support-grid");
    const supportSec = screen.getByTestId("admin-support-log-section");
    const auditSec = screen.getByTestId("admin-audit-log-section");

    expect(grid.className).toContain("min-w-0");
    expect(grid.className).toContain("grid-cols-1");
    expect(supportSec.className).toContain("min-w-0");
    expect(supportSec.className).toContain("max-w-full");
    expect(supportSec.className).toContain("overflow-hidden");
    expect(auditSec.className).toContain("min-w-0");
    expect(auditSec.className).toContain("max-w-full");
    expect(auditSec.className).toContain("overflow-hidden");

    const longSubject = screen.getByText(/ДужеДовгаТемаЗверненняБезПробілів/);
    expect(longSubject.className).toContain("break-words");
    expect(longSubject.className).not.toContain("truncate");

    const longAuditTarget = screen.getByText(/very\.long\.host\.email\.address/);
    expect(longAuditTarget.className).toContain("break-words");
    expect(longAuditTarget.className).not.toContain("truncate");

    const filterInput = screen.getByPlaceholderText("Фільтр журналу…");
    expect(filterInput.className).toContain("w-full");
    unmount();

    // Verify Commissions tab renders the delinquency automation schedule & financial safety notice
    render(<AdminCommissionsPage />);
    const schedule = screen.getByTestId("commission-delinquency-schedule");
    expect(schedule.textContent).toContain("Автоматичний регламент контролю простроченої комісії");
    expect(schedule.textContent).toContain("автоматичне зняття обмежень");
    expect(schedule.textContent).toContain("не списує борг");
  });
});
