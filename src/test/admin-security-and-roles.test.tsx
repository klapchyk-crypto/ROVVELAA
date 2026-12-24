import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminUsersPage } from "@/cabinets/admin/AdminAnalyticsAndPeople";
import {
  AdminCommissionsPage,
  AdminLegalPage,
  AdminSettingsPage,
} from "@/cabinets/admin/AdminFinanceDisputesAndSystem";
import { AdminBookingsPage, AdminListingsPage } from "@/cabinets/admin/AdminInventoryAndBookings";
import { FULL_ADMIN_PERMISSIONS, NONE_ADMIN_PERMISSIONS } from "@/modules/shared/rules";
import {
  adminDeleteUser,
  appointAdminByEmail,
  changeCurrentAccountPassword,
  getState,
  isCurrentUserPrimaryAdmin,
  moderate,
  resetDemo,
  setAuthSessionForTests,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setPasswordChangeHandlerForTests,
  setState,
  setUserAdminRole,
  setUserStatus,
  toggleCategory,
  updateAdminPermissions,
  updateLegalDocument,
  updateListingCommissionOverride,
  updateSettings,
} from "@/modules/shared/store";
import type { AdminPermissions } from "@/modules/shared/types";
import { handleCommercialApi } from "@/server/commercial-api";
import { setAuthVerifierForTests } from "@/server/supabase-auth-verify";
import { buildTestFixtureState } from "./fixtures";

function seedAdminHierarchyFixture() {
  const base = buildTestFixtureState();
  const primaryAdmin = {
    id: "u-primary-admin",
    uid: "u-primary-admin",
    name: "Власник Проєкту",
    email: "klapchyk@gmail.com",
    phone: "+380671111111",
    role: "admin" as const,
    isPrimaryAdmin: true,
    canHost: true,
    status: "active" as const,
    city: "Київ",
    joinedAt: "2026-01-01",
    lastActive: "2026-04-18T10:00:00",
    about: "",
    activity: [],
  };
  const appointedAdmin = {
    id: "u-appointed-admin",
    uid: "u-appointed-admin",
    name: "Призначений Адмін",
    email: "ops.admin@rovvela.test",
    phone: "+380672222222",
    role: "admin" as const,
    canHost: true,
    status: "active" as const,
    city: "Львів",
    joinedAt: "2026-02-01",
    lastActive: "2026-04-18T10:00:00",
    about: "",
    activity: [],
  };
  const secondAppointedAdmin = {
    id: "u-appointed-admin-2",
    uid: "u-appointed-admin-2",
    name: "Другий Адмін",
    email: "second.admin@rovvela.test",
    phone: "+380673333333",
    role: "admin" as const,
    canHost: true,
    status: "active" as const,
    city: "Одеса",
    joinedAt: "2026-02-15",
    lastActive: "2026-04-18T10:00:00",
    about: "",
    activity: [],
  };
  const regularTraveler = {
    id: "u-reg-traveler",
    uid: "u-reg-traveler",
    name: "Марія Мандрівниця",
    email: "maria.traveler@rovvela.test",
    phone: "+380674444444",
    role: "traveler" as const,
    canHost: false,
    status: "active" as const,
    city: "Київ",
    joinedAt: "2026-03-01",
    lastActive: "2026-04-18T10:00:00",
    about: "",
    activity: [],
  };

  resetDemo({
    ...base,
    role: "admin",
    users: [primaryAdmin, appointedAdmin, secondAppointedAdmin, regularTraveler],
  });
}

function loginAsPrimaryAdmin() {
  setAuthSessionForTests({
    authReady: true,
    uid: "u-primary-admin",
    email: "klapchyk@gmail.com",
    emailVerified: true,
    displayName: "Власник Проєкту",
    photoURL: null,
    isAdmin: true,
    isPrimaryAdmin: true,
    accountRole: "admin",
    canHost: true,
    dbSeeded: true,
    syncing: false,
  });
}

function loginAsAppointedAdmin(adminPermissions?: AdminPermissions) {
  if (adminPermissions) {
    setState((s) => ({
      ...s,
      users: s.users.map((u) =>
        u.id === "u-appointed-admin" ? { ...u, adminPermissions } : u,
      ),
    }));
  }
  setAuthSessionForTests({
    authReady: true,
    uid: "u-appointed-admin",
    email: "ops.admin@rovvela.test",
    emailVerified: true,
    displayName: "Призначений Адмін",
    photoURL: null,
    isAdmin: true,
    isPrimaryAdmin: false,
    adminPermissions,
    accountRole: "admin",
    canHost: true,
    dbSeeded: true,
    syncing: false,
  });
}

describe("ROVVELA Admin Cabinet: password change, admin appointment & Primary Admin protection", () => {
  beforeEach(() => {
    seedAdminHierarchyFixture();
    setPasswordChangeHandlerForTests(null);
    setAuthVerifierForTests(null);
  });

  afterEach(() => {
    setPasswordChangeHandlerForTests(null);
    setAuthVerifierForTests(null);
  });

  it("requires valid current password to change admin password and never logs password secrets", async () => {
    loginAsAppointedAdmin();

    const activeSecret = "OldSecret#2026";
    const nextSecret = "NewStrong#2027!";
    const handler = vi.fn(async (currentPwd: string, _newPwd: string) => {
      if (currentPwd !== activeSecret) {
        throw new Error("Невірний поточний пароль.");
      }
    });
    setPasswordChangeHandlerForTests(handler);

    // Rejects wrong current password
    await expect(
      changeCurrentAccountPassword("WrongPassword1!", nextSecret, nextSecret),
    ).rejects.toThrow("Невірний поточний пароль.");

    // Rejects weak new password (< 8 chars)
    await expect(
      changeCurrentAccountPassword(activeSecret, "short", "short"),
    ).rejects.toThrow("щонайменше 8 символів");

    // Rejects mismatched confirmation
    await expect(
      changeCurrentAccountPassword(activeSecret, nextSecret, "Different#2027!"),
    ).rejects.toThrow("не збігаються");

    // Succeeds via UI form inside AdminSettingsPage
    render(<AdminSettingsPage />);

    const currentInput = screen.getByTestId("admin-current-password-input") as HTMLInputElement;
    const newInput = screen.getByTestId("admin-new-password-input") as HTMLInputElement;
    const confirmInput = screen.getByTestId("admin-confirm-password-input") as HTMLInputElement;
    const submitBtn = screen.getByTestId("admin-change-password-submit");

    fireEvent.change(currentInput, { target: { value: "WrongOne123" } });
    fireEvent.change(newInput, { target: { value: nextSecret } });
    fireEvent.change(confirmInput, { target: { value: nextSecret } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByTestId("admin-password-error").textContent).toContain(
        "Невірний поточний пароль",
      );
    });

    // Now supply valid current password
    fireEvent.change(currentInput, { target: { value: activeSecret } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByTestId("admin-password-success").textContent).toContain(
        "Пароль успішно оновлено",
      );
    });

    // Inputs cleared after success
    expect(currentInput.value).toBe("");
    expect(newInput.value).toBe("");
    expect(confirmInput.value).toBe("");

    // Audit recorded without leaking any password
    const latestAudit = getState().audit[0];
    expect(latestAudit?.action).toContain("Змінено пароль");
    expect(JSON.stringify(getState().audit)).not.toContain(activeSecret);
    expect(JSON.stringify(getState().audit)).not.toContain(nextSecret);
  });

  it("allows Primary Admin to appoint, revoke, block, and delete appointed admins while protecting self", async () => {
    loginAsPrimaryAdmin();
    expect(isCurrentUserPrimaryAdmin()).toBe(true);

    const { unmount } = render(<AdminUsersPage />);

    // Primary admin badge is displayed on owner row, with NO delete/block/revoke controls on self
    expect(screen.getByTestId("primary-admin-badge-u-primary-admin")).toBeTruthy();
    expect(screen.queryByTestId("revoke-admin-btn-u-primary-admin")).toBeNull();
    expect(screen.queryByTestId("delete-user-btn-u-primary-admin")).toBeNull();

    // Primary Admin appoints regular traveler as Admin via UI
    fireEvent.click(screen.getByTestId("grant-admin-btn-u-reg-traveler"));
    fireEvent.click(screen.getByTestId("confirm-grant-admin-btn-u-reg-traveler"));

    await waitFor(() => {
      const updated = getState().users.find((u) => u.id === "u-reg-traveler");
      expect(updated?.role).toBe("admin");
      expect(updated?.canHost).toBe(true);
    });

    // Primary Admin revokes admin role from newly appointed user (restores traveler)
    fireEvent.click(screen.getByTestId("revoke-admin-btn-u-reg-traveler"));
    fireEvent.click(screen.getByTestId("confirm-revoke-admin-btn-u-reg-traveler"));

    await waitFor(() => {
      const demoted = getState().users.find((u) => u.id === "u-reg-traveler");
      expect(demoted?.role).toBe("traveler");
    });

    unmount();

    // Primary Admin can block & unblock an appointed admin
    setUserStatus("u-appointed-admin-2", "blocked", "Тимчасове призупинення");
    expect(getState().users.find((u) => u.id === "u-appointed-admin-2")?.status).toBe("blocked");
    setUserStatus("u-appointed-admin-2", "active", "Відновлено");
    expect(getState().users.find((u) => u.id === "u-appointed-admin-2")?.status).toBe("active");

    // Primary Admin can delete an appointed admin who has no real listings/bookings
    await adminDeleteUser("u-appointed-admin-2", "Завершено повноваження");
    expect(getState().users.some((u) => u.id === "u-appointed-admin-2")).toBe(false);

    // Primary Admin CANNOT demote, block, or delete themselves
    await expect(setUserAdminRole("u-primary-admin", false)).rejects.toThrow(
      "головного адміністратора",
    );
    expect(() => setUserStatus("u-primary-admin", "blocked", "self")).toThrow(
      "головного адміністратора",
    );
    expect(() => adminDeleteUser("u-primary-admin")).toThrow("головного адміністратора");
  });

  it("strictly prevents appointed admins from appointing, revoking, blocking, or deleting other admins or Primary Admin", async () => {
    loginAsAppointedAdmin();
    expect(isCurrentUserPrimaryAdmin()).toBe(false);

    const { unmount } = render(<AdminUsersPage />);

    // UI must NOT show grant-admin, revoke-admin, block, or delete on Primary Admin or other appointed admin
    expect(screen.queryByTestId("grant-admin-btn-u-reg-traveler")).toBeNull();
    expect(screen.queryByTestId("revoke-admin-btn-u-primary-admin")).toBeNull();
    expect(screen.queryByTestId("revoke-admin-btn-u-appointed-admin-2")).toBeNull();
    expect(screen.queryByTestId("toggle-block-btn-u-primary-admin")).toBeNull();
    expect(screen.queryByTestId("delete-user-btn-u-primary-admin")).toBeNull();
    expect(screen.queryByTestId("toggle-block-btn-u-appointed-admin-2")).toBeNull();
    expect(screen.queryByTestId("delete-user-btn-u-appointed-admin-2")).toBeNull();

    // Protected labels are displayed instead
    expect(screen.getByTestId("protected-admin-label-u-primary-admin").textContent).toContain(
      "Захищений акаунт власника",
    );
    expect(screen.getByTestId("protected-admin-label-u-appointed-admin-2").textContent).toContain(
      "Керує головний адмін",
    );

    // Appointed admin STILL has full standard access to manage regular travelers
    expect(screen.getByTestId("toggle-block-btn-u-reg-traveler")).toBeTruthy();

    unmount();

    // Direct store calls must ALSO be rejected (defense-in-depth)
    await expect(setUserAdminRole("u-reg-traveler", true)).rejects.toThrow(
      "Лише головний адміністратор",
    );
    await expect(setUserAdminRole("u-appointed-admin-2", false)).rejects.toThrow(
      "Лише головний адміністратор",
    );
    await expect(setUserAdminRole("u-primary-admin", false)).rejects.toThrow(
      "Лише головний адміністратор",
    );
    expect(() => setUserStatus("u-primary-admin", "blocked", "attack")).toThrow(
      "головного адміністратора",
    );
    expect(() => setUserStatus("u-appointed-admin-2", "blocked", "attack")).toThrow(
      "Лише головний адміністратор",
    );
    expect(() => adminDeleteUser("u-primary-admin")).toThrow("головного адміністратора");
    expect(() => adminDeleteUser("u-appointed-admin-2")).toThrow("Лише головний адміністратор");
    expect(() => setHostBookingRestriction("u-primary-admin", true, "attack")).toThrow(
      "головного адміністратора",
    );
    expect(() => setHostCommissionOverride("u-primary-admin", 25, "attack")).toThrow(
      "Лише головний адміністратор",
    );

    setUserStatus("u-reg-traveler", "blocked", "Порушення правил");
    expect(getState().users.find((u) => u.id === "u-reg-traveler")?.status).toBe("blocked");
  });

  it("enforces server-side RBAC on GET /api/admin/access and POST /api/admin/admins", async () => {
    // 1. Unauthenticated request -> 401
    const unauthRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: "u-reg-traveler", action: "grant" }),
      }),
    );
    expect(unauthRes.status).toBe(401);

    // 2. Appointed (non-primary) admin -> GET /api/admin/access returns isPrimaryAdmin: false, POST /api/admin/admins -> 403
    setAuthVerifierForTests(async () => ({
      uid: "u-appointed-admin",
      email: "ops.admin@rovvela.test",
      emailVerified: true,
      isAdmin: true,
      isPrimaryAdmin: false,
      role: "admin",
    }));

    const accessAppointed = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/access", {
        method: "GET",
        headers: { authorization: "Bearer token-appointed" },
      }),
    );
    expect(accessAppointed.status).toBe(200);
    const accessAppointedJson = (await accessAppointed.json()) as {
      authorized: boolean;
      isPrimaryAdmin: boolean;
    };
    expect(accessAppointedJson.authorized).toBe(true);
    expect(accessAppointedJson.isPrimaryAdmin).toBe(false);

    const appointedGrantRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-appointed",
          "content-type": "application/json",
        },
        body: JSON.stringify({ userId: "u-reg-traveler", action: "grant" }),
      }),
    );
    expect(appointedGrantRes.status).toBe(403);

    // 3. Primary Admin -> GET /api/admin/access returns isPrimaryAdmin: true
    setAuthVerifierForTests(async () => ({
      uid: "u-primary-admin",
      email: "klapchyk@gmail.com",
      emailVerified: true,
      isAdmin: true,
      isPrimaryAdmin: true,
      role: "admin",
    }));

    const accessPrimary = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/access", {
        method: "GET",
        headers: { authorization: "Bearer token-primary" },
      }),
    );
    expect(accessPrimary.status).toBe(200);
    const accessPrimaryJson = (await accessPrimary.json()) as {
      authorized: boolean;
      isPrimaryAdmin: boolean;
    };
    expect(accessPrimaryJson.authorized).toBe(true);
    expect(accessPrimaryJson.isPrimaryAdmin).toBe(true);

    // 4. Primary Admin targeting self -> 403
    const selfRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-primary",
          "content-type": "application/json",
        },
        body: JSON.stringify({ userId: "u-primary-admin", action: "revoke" }),
      }),
    );
    expect(selfRes.status).toBe(403);

    // 5. Rejects malformed/filter-injection userId -> 400
    const injectionRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-primary",
          "content-type": "application/json",
        },
        body: JSON.stringify({ userId: "u1,role.eq.admin", action: "delete" }),
      }),
    );
    expect(injectionRes.status).toBe(400);

    // 6. Rejects unknown action -> 400
    const badActionRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-primary",
          "content-type": "application/json",
        },
        body: JSON.stringify({ userId: "u-reg-traveler", action: "make_superadmin" }),
      }),
    );
    expect(badActionRes.status).toBe(400);
  });

  it("includes additive SQL Migration 0018 protecting Primary Admin at PostgreSQL trigger & RPC level", () => {
    const sqlPath = resolve(
      process.cwd(),
      "supabase/migrations/202604180018_primary_admin_and_admin_management.sql",
    );
    const sql = readFileSync(sqlPath, "utf8");
    expect(sql).toContain("add column if not exists is_primary_admin boolean not null default false");
    expect(sql).toContain("where lower(email) = 'klapchyk@gmail.com'");
    expect(sql).toContain("create or replace function public.is_primary_admin()");
    expect(sql).toContain("Changing is_primary_admin is forbidden");
    expect(sql).toContain("Only primary administrator can appoint administrators");
    expect(sql).toContain("Only primary administrator can modify other administrators");
    expect(sql).toContain("trg_protect_admin_profile_delete");
    expect(sql).toContain("Only primary administrator can delete other administrators");
    expect(sql).toContain("create or replace function public.admin_manage_admin_role");
  });

  it("restores host role when revoking admin from a user who owns active listings", async () => {
    loginAsPrimaryAdmin();
    setState((s) => ({
      ...s,
      listings: [
        {
          ...s.listings[0]!,
          id: "lst-owned-by-admin2",
          hostId: "u-appointed-admin-2",
          hostUid: "u-appointed-admin-2",
          status: "published",
        },
        ...s.listings,
      ],
    }));

    await setUserAdminRole("u-appointed-admin-2", false);
    const demoted = getState().users.find((u) => u.id === "u-appointed-admin-2");
    expect(demoted?.role).toBe("host");
    expect(demoted?.canHost).toBe(true);
  });

  it("allows Primary Admin to appoint an admin by email with individual permissions and update them anytime", async () => {
    loginAsPrimaryAdmin();

    const { unmount } = render(<AdminUsersPage />);

    // Primary Admin sees appoint-by-email card
    expect(screen.getByTestId("appoint-admin-by-email-card")).toBeTruthy();

    // Uncheck siteSettings and bankingRequisites, keep commissionsFinance & usersListings
    fireEvent.click(screen.getByTestId("appoint-perm-siteSettings"));
    fireEvent.click(screen.getByTestId("appoint-perm-bankingRequisites"));
    fireEvent.change(screen.getByTestId("appoint-admin-email-input"), {
      target: { value: "maria.traveler@rovvela.test" },
    });
    fireEvent.click(screen.getByTestId("appoint-admin-submit-btn"));

    await waitFor(() => {
      const updated = getState().users.find((u) => u.id === "u-reg-traveler");
      expect(updated?.role).toBe("admin");
      expect(updated?.adminPermissions).toEqual({
        siteSettings: false,
        commissionsFinance: true,
        bankingRequisites: false,
        usersListings: true,
      });
    });

    // Now Primary Admin opens inline permission editor and closes all permissions
    fireEvent.click(screen.getByTestId("edit-admin-perms-btn-u-reg-traveler"));
    fireEvent.click(screen.getByTestId("admin-perm-none-u-reg-traveler"));
    fireEvent.click(screen.getByTestId("save-admin-perms-btn-u-reg-traveler"));

    await waitFor(() => {
      const updated = getState().users.find((u) => u.id === "u-reg-traveler");
      expect(updated?.adminPermissions).toEqual(NONE_ADMIN_PERMISSIONS);
    });

    unmount();

    // Non-primary admin cannot appoint by email or modify permissions
    loginAsAppointedAdmin(FULL_ADMIN_PERMISSIONS);
    await expect(
      appointAdminByEmail("maria.traveler@rovvela.test", FULL_ADMIN_PERMISSIONS),
    ).rejects.toThrow("Лише головний адміністратор");
    await expect(
      updateAdminPermissions("u-appointed-admin-2", NONE_ADMIN_PERMISSIONS),
    ).rejects.toThrow("Лише головний адміністратор");
  });

  it("blocks restricted admins from bypassing permissions via direct store mutations", async () => {
    // 1. Admin with ONLY siteSettings enabled
    loginAsAppointedAdmin({
      siteSettings: true,
      commissionsFinance: false,
      bankingRequisites: false,
      usersListings: false,
    });

    // Allowed: site settings
    updateSettings({ minPhotos: 4, premoderation: false });
    expect(getState().settings.minPhotos).toBe(4);
    expect(getState().settings.premoderation).toBe(false);

    // Denied: banking requisites, commissions, and users/listings
    expect(() => updateSettings({ operatorBankCard: "4149 4991 1234 5678" })).toThrow(
      "Банківські картки та платіжні реквізити",
    );
    expect(() => updateSettings({ commissionPct: 12 })).toThrow(
      "Комісії та фінансові налаштування",
    );
    expect(() => setUserStatus("u-reg-traveler", "blocked", "bypass")).toThrow(
      "Користувачі та оголошення",
    );
    const listingId = getState().listings[0]!.id;
    expect(() => moderate(listingId, "pause", "bypass")).toThrow("Користувачі та оголошення");
    expect(() => updateListingCommissionOverride(listingId, 8, "bypass")).toThrow(
      "Комісії та фінансові налаштування",
    );
    expect(() => setHostCommissionOverride("u-reg-traveler", 8, "bypass")).toThrow(
      "Комісії та фінансові налаштування",
    );

    // 2. Admin with ONLY bankingRequisites enabled
    loginAsAppointedAdmin({
      siteSettings: false,
      commissionsFinance: false,
      bankingRequisites: true,
      usersListings: false,
    });

    updateSettings({
      operatorBankCard: "4149 4991 1111 2222",
      operatorIban: "UA213223130000026007233566001",
    });
    expect(getState().settings.operatorBankCard).toBe("4149 4991 1111 2222");

    expect(() => updateSettings({ premoderation: true })).toThrow("Налаштування сайту");
    expect(() => toggleCategory("house", "Будинок")).toThrow("Налаштування сайту");
    expect(() =>
      updateLegalDocument("terms", {
        title: "Hacked",
        summary: "x",
        version: "9.9",
        content: "x",
      }),
    ).toThrow("Налаштування сайту");
  });

  it("enforces granular section guards in Admin UI pages while keeping password change accessible", () => {
    // Fully restricted admin (all 4 permissions disabled)
    loginAsAppointedAdmin({ ...NONE_ADMIN_PERMISSIONS });

    const r1 = render(<AdminListingsPage />);
    expect(screen.getByTestId("admin-permission-denied")).toBeTruthy();
    r1.unmount();

    const r2 = render(<AdminUsersPage />);
    expect(screen.getByTestId("admin-permission-denied")).toBeTruthy();
    r2.unmount();

    const r3 = render(<AdminBookingsPage />);
    expect(screen.getByTestId("admin-permission-denied")).toBeTruthy();
    r3.unmount();

    const r4 = render(<AdminCommissionsPage />);
    expect(screen.getByTestId("admin-permission-denied")).toBeTruthy();
    r4.unmount();

    const r5 = render(<AdminLegalPage />);
    expect(screen.getByTestId("admin-permission-denied")).toBeTruthy();
    r5.unmount();

    // Password change on AdminSettingsPage stays available while site settings form is blocked
    const r6 = render(<AdminSettingsPage />);
    expect(screen.getByTestId("admin-current-password-input")).toBeTruthy();
    expect(screen.getByTestId("site-settings-restricted-notice")).toBeTruthy();
    expect(screen.queryByTestId("admin-site-settings-form")).toBeNull();
    r6.unmount();

    // Banking-only admin sees banking requisites form, NOT commission claims, and can save card cleanly
    loginAsAppointedAdmin({
      siteSettings: false,
      commissionsFinance: false,
      bankingRequisites: true,
      usersListings: false,
    });
    const r7 = render(<AdminCommissionsPage />);
    expect(screen.getByTestId("admin-settlement-requisites")).toBeTruthy();
    expect(screen.getByTestId("commissions-finance-restricted-notice")).toBeTruthy();
    expect(screen.queryByTestId("admin-pending-claims")).toBeNull();
    fireEvent.change(screen.getByTestId("admin-bank-card-input"), {
      target: { value: "5168755400001111" },
    });
    fireEvent.click(screen.getByTestId("admin-save-requisites-btn"));
    expect(getState().settings.operatorBankCard).toBe("5168 7554 0000 1111");
    r7.unmount();

    // Commissions-only admin sees commission claims, NOT banking requisites form
    loginAsAppointedAdmin({
      siteSettings: false,
      commissionsFinance: true,
      bankingRequisites: false,
      usersListings: false,
    });
    const r8 = render(<AdminCommissionsPage />);
    expect(screen.getByTestId("admin-pending-claims")).toBeTruthy();
    expect(screen.getByTestId("banking-requisites-restricted-notice")).toBeTruthy();
    expect(screen.queryByTestId("admin-settlement-requisites")).toBeNull();
    r8.unmount();
  });

  it("enforces granular admin permissions on server /api/* endpoints", async () => {
    const restrictedPerms: AdminPermissions = {
      siteSettings: false,
      commissionsFinance: false,
      bankingRequisites: true,
      usersListings: false,
    };

    setAuthVerifierForTests(async () => ({
      uid: "u-appointed-admin",
      email: "ops.admin@rovvela.test",
      emailVerified: true,
      isAdmin: true,
      isPrimaryAdmin: false,
      adminPermissions: restrictedPerms,
      role: "admin",
    }));

    // GET /api/admin/access returns server-resolved granular permissions
    const accessRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/access", {
        method: "GET",
        headers: { authorization: "Bearer token-restricted" },
      }),
    );
    expect(accessRes.status).toBe(200);
    const accessBody = (await accessRes.json()) as {
      authorized: boolean;
      isPrimaryAdmin: boolean;
      adminPermissions: AdminPermissions;
    };
    expect(accessBody.authorized).toBe(true);
    expect(accessBody.isPrimaryAdmin).toBe(false);
    expect(accessBody.adminPermissions).toEqual(restrictedPerms);

    // Denied: siteSettings endpoints -> 403
    const modesRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/platform-modes", {
        method: "POST",
        headers: {
          authorization: "Bearer token-restricted",
          "content-type": "application/json",
        },
        body: JSON.stringify({ testModeEnabled: true }),
      }),
    );
    expect(modesRes.status).toBe(403);

    const cleanupRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/test-data/cleanup", {
        method: "POST",
        headers: {
          authorization: "Bearer token-restricted",
          "content-type": "application/json",
        },
        body: JSON.stringify({ scope: "all" }),
      }),
    );
    expect(cleanupRes.status).toBe(403);

    // Denied: usersListings endpoint -> 403
    const testersRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/testers", {
        method: "POST",
        headers: {
          authorization: "Bearer token-restricted",
          "content-type": "application/json",
        },
        body: JSON.stringify({ userId: "u-reg-traveler", isTestAccount: true }),
      }),
    );
    expect(testersRes.status).toBe(403);

    // Denied: commissionsFinance endpoints -> 403
    const auditRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/payments/audit", {
        method: "GET",
        headers: { authorization: "Bearer token-restricted" },
      }),
    );
    expect(auditRes.status).toBe(403);

    const payoutRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/payouts/provider-dispatch", {
        method: "POST",
        headers: {
          authorization: "Bearer token-restricted",
          "content-type": "application/json",
        },
        body: JSON.stringify({ payoutId: "po-1", amount: 500, recipient: "UA123" }),
      }),
    );
    expect(payoutRes.status).toBe(403);

    const autoRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/automation/run", {
        method: "POST",
        headers: { authorization: "Bearer token-restricted" },
      }),
    );
    expect(autoRes.status).toBe(403);

    // Denied: non-primary admin calling update_permissions -> 403
    const updatePermDenied = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-restricted",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          userId: "u-appointed-admin-2",
          action: "update_permissions",
          permissions: FULL_ADMIN_PERMISSIONS,
        }),
      }),
    );
    expect(updatePermDenied.status).toBe(403);

    // Primary Admin payload validation on POST /api/admin/admins
    setAuthVerifierForTests(async () => ({
      uid: "u-primary-admin",
      email: "klapchyk@gmail.com",
      emailVerified: true,
      isAdmin: true,
      isPrimaryAdmin: true,
      adminPermissions: FULL_ADMIN_PERMISSIONS,
      role: "admin",
    }));

    const badEmailRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-primary",
          "content-type": "application/json",
        },
        body: JSON.stringify({ email: "not-an-email", action: "grant" }),
      }),
    );
    expect(badEmailRes.status).toBe(400);

    const badPermsRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-primary",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          userId: "u-appointed-admin",
          action: "update_permissions",
          permissions: { siteSettings: "yes" },
        }),
      }),
    );
    expect(badPermsRes.status).toBe(400);

    const selfPermsRes = await handleCommercialApi(
      new Request("https://rovvelaa.vercel.app/api/admin/admins", {
        method: "POST",
        headers: {
          authorization: "Bearer token-primary",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          userId: "u-primary-admin",
          action: "update_permissions",
          permissions: NONE_ADMIN_PERMISSIONS,
        }),
      }),
    );
    expect(selfPermsRes.status).toBe(403);
  });

  it("includes additive SQL Migration 0020 enforcing granular permissions in RLS, triggers, and RPCs without current_user/session_user", () => {
    const sqlPath = resolve(
      process.cwd(),
      "supabase/migrations/202604200020_granular_admin_permissions.sql",
    );
    const sql = readFileSync(sqlPath, "utf8");
    // Self-contained Primary Admin foundation (safe even if 0018 was not run beforehand)
    expect(sql).toContain("add column if not exists is_primary_admin boolean not null default false");
    expect(sql).toContain("create or replace function public.is_primary_admin()");
    expect(sql).toContain("set search_path = public, pg_temp");
    expect(sql).toContain("from auth.users u");
    expect(sql).toContain("revoke all on function public.is_primary_admin() from public, anon;");
    expect(sql).toContain(
      "grant execute on function public.is_primary_admin() to authenticated, service_role;",
    );
    // Function & trigger definition order (safe recovery from partially applied Production state):
    // 1) columns -> 2) is_primary_admin -> 3) admin_has_permission -> 4) prevent_profile_privilege_escalation + trigger -> 5) backfill UPDATE public.profiles
    const idxAddPrimaryCol = sql.indexOf("add column if not exists is_primary_admin");
    const idxAddPermsCol = sql.indexOf("add column if not exists admin_permissions");
    const idxPrimaryFn = sql.indexOf("create or replace function public.is_primary_admin()");
    const idxHasPermFn = sql.indexOf("create or replace function public.admin_has_permission");
    const idxEscalationFn = sql.indexOf("create or replace function public.prevent_profile_privilege_escalation()");
    const idxEscalationTrg = sql.indexOf("create trigger trg_prevent_profile_privilege_escalation");
    const idxBackfillUpdate = sql.indexOf("update public.profiles p");

    expect(idxAddPrimaryCol).toBeGreaterThan(-1);
    expect(idxAddPermsCol).toBeGreaterThan(-1);
    expect(idxPrimaryFn).toBeGreaterThan(idxAddPrimaryCol);
    expect(idxPrimaryFn).toBeGreaterThan(idxAddPermsCol);
    expect(idxHasPermFn).toBeGreaterThan(idxPrimaryFn);
    expect(idxEscalationFn).toBeGreaterThan(idxHasPermFn);
    expect(idxEscalationTrg).toBeGreaterThan(idxEscalationFn);
    expect(idxBackfillUpdate).toBeGreaterThan(idxEscalationTrg);
    expect(sql).toContain("v_pg_role not in ('anon', 'authenticated')");
    // Anti-escalation & trigger attachment
    expect(sql).toContain("Changing auth_user_id is forbidden");
    expect(sql).toContain("Impersonating primary administrator email is forbidden");
    expect(sql).toContain("create trigger trg_prevent_profile_privilege_escalation");
    expect(sql).toContain("create trigger trg_protect_admin_profile_delete");
    expect(sql).toContain("and coalesce(is_primary_admin, false) = false");

    expect(sql).toContain("add column if not exists admin_permissions jsonb");
    expect(sql).toContain("create or replace function public.admin_has_permission");
    expect(sql).toContain("create or replace function public.admin_appoint_by_email");
    expect(sql).toContain("create or replace function public.admin_set_admin_permissions");
    expect(sql).toContain("trg_platform_settings_enforce_permissions");
    expect(sql).toContain("trg_listings_enforce_admin_permissions");
    expect(sql).toContain("public.admin_has_permission('site_settings')");
    expect(sql).toContain("public.admin_has_permission('commissions_finance')");
    expect(sql).toContain("public.admin_has_permission('banking_requisites')");
    expect(sql).toContain("public.admin_has_permission('users_listings')");
    // Strictly never use current_user, session_user, or search_path-unsafe gen_random_bytes in executable SQL
    const executableSql = sql.replace(/--.*$/gm, "");
    expect(executableSql).not.toMatch(/\bcurrent_user\b/i);
    expect(executableSql).not.toMatch(/\bsession_user\b/i);
    expect(executableSql).not.toMatch(/\bgen_random_bytes\b/i);

    // Zero overbroad `FOR ALL` RLS policies in Migration 0020 (independent SELECT/INSERT/UPDATE/DELETE)
    expect(executableSql).not.toMatch(/\bfor\s+all\b/i);

    // Financial, booking, and audit history preservation & anti-bypass guards
    expect(executableSql).toContain("trg_listings_protect_history_delete");
    expect(executableSql).toContain("trg_commission_entries_protect_history");
    expect(executableSql).toContain("trg_admin_logs_immutable");
    expect(executableSql).toContain("create or replace function public.prevent_host_listing_bypass()");
    expect(executableSql).toContain("create or replace function public.enforce_booking_status_transitions()");
    expect(executableSql).toContain("create or replace function public.confirm_booking_payment_atomic");
    expect(executableSql).toContain("create or replace function public.cancel_booking_atomic");
    expect(executableSql).toContain("create or replace function public.host_delete_listing_safe");
    expect(executableSql).toContain("create or replace function public.host_archive_listing");
    expect(executableSql).toContain("'mode', 'soft_deleted'");
    expect(executableSql).toContain("revoke delete on table public.platform_settings from public, anon, authenticated;");
    expect(executableSql).toContain("revoke delete on table public.profiles from public, anon, authenticated;");
    expect(executableSql).toContain("revoke update, delete on table public.admin_logs from public, anon, authenticated;");
    expect(executableSql).toContain('create policy "listings_public_read_anon" on public.listings');
    expect(executableSql).toContain('create policy "listings_public_read_authenticated" on public.listings');
  });
});
