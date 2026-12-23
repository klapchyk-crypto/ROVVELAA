import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminUsersPage } from "@/cabinets/admin/AdminAnalyticsAndPeople";
import { AdminSettingsPage } from "@/cabinets/admin/AdminFinanceDisputesAndSystem";
import {
  adminDeleteUser,
  changeCurrentAccountPassword,
  getState,
  isCurrentUserPrimaryAdmin,
  resetDemo,
  setAuthSessionForTests,
  setHostBookingRestriction,
  setHostCommissionOverride,
  setPasswordChangeHandlerForTests,
  setState,
  setUserAdminRole,
  setUserStatus,
} from "@/modules/shared/store";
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

function loginAsAppointedAdmin() {
  setAuthSessionForTests({
    authReady: true,
    uid: "u-appointed-admin",
    email: "ops.admin@rovvela.test",
    emailVerified: true,
    displayName: "Призначений Адмін",
    photoURL: null,
    isAdmin: true,
    isPrimaryAdmin: false,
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
});
