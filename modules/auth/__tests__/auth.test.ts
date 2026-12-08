import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateUser,
  mockDeleteUser,
  mockVerifyIdToken,
  mockCreateSessionCookie,
  mockVerifySessionCookie,
  mockRevokeRefreshTokens,
  mockFindByEmail,
  mockFindByUid,
  mockCreateUserWithRole,
  mockCookiesGet,
  mockRedirect,
  mockSignInWithEmailAndPassword,
  mockSendPasswordResetEmail,
  mockSignOut,
} = vi.hoisted(() => ({
  mockCreateUser: vi.fn(),
  mockDeleteUser: vi.fn(),
  mockVerifyIdToken: vi.fn(),
  mockCreateSessionCookie: vi.fn(),
  mockVerifySessionCookie: vi.fn(),
  mockRevokeRefreshTokens: vi.fn(),
  mockFindByEmail: vi.fn(),
  mockFindByUid: vi.fn(),
  mockCreateUserWithRole: vi.fn(),
  mockCookiesGet: vi.fn(),
  mockRedirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
  mockSignInWithEmailAndPassword: vi.fn(),
  mockSendPasswordResetEmail: vi.fn(),
  mockSignOut: vi.fn(),
}));

vi.mock("@/lib/firebase/admin", () => ({
  getFirebaseAdminAuth: () => ({
    createUser: mockCreateUser,
    deleteUser: mockDeleteUser,
    verifyIdToken: mockVerifyIdToken,
    createSessionCookie: mockCreateSessionCookie,
    verifySessionCookie: mockVerifySessionCookie,
    revokeRefreshTokens: mockRevokeRefreshTokens,
  }),
}));

vi.mock("@/modules/auth/auth.repository", () => ({
  findAuthUserByEmail: mockFindByEmail,
  findAuthUserByFirebaseUid: mockFindByUid,
  createAuthUserWithRole: mockCreateUserWithRole,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: mockCookiesGet,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
  unstable_rethrow: () => undefined,
}));

vi.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: mockSignInWithEmailAndPassword,
  sendPasswordResetEmail: mockSendPasswordResetEmail,
  signOut: mockSignOut,
}));

vi.mock("@/lib/firebase/client", () => ({
  getFirebaseClientAuth: () => ({}),
}));

import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from "@/modules/auth/auth.schema";
import {
  createSessionFromIdToken,
  registerUser,
  revokeSessionCookie,
  SESSION_COOKIE_NAME,
  verifySessionAndLoadUser,
} from "@/modules/auth/auth.service";
import { getSessionCookieOptions } from "@/modules/auth/auth.session";
import {
  requireApiAuth,
  requireApiRole,
  requireAuth,
  requireRole,
} from "@/modules/auth/auth.guards";
import {
  mapFirebaseClientAuthError,
  sendFirebasePasswordReset,
} from "@/modules/auth/auth.client";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "@/lib/errors";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as sessionRoute } from "@/app/api/auth/session/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { GET as meRoute } from "@/app/api/auth/me/route";
import { NextRequest } from "next/server";

describe("ServiceHub Authentication Module", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Scenario 1: Customer registration
  it("registers a CUSTOMER in Firebase and PostgreSQL without storing password", async () => {
    mockFindByEmail.mockResolvedValue(null);
    mockCreateUser.mockResolvedValue({ uid: "fb-cust-1" });
    mockCreateUserWithRole.mockResolvedValue({
      id: "db-cust-1",
      firebaseUid: "fb-cust-1",
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      isActive: true,
      roles: ["CUSTOMER"],
    });

    const user = await registerUser({
      firstName: "Alice",
      lastName: "Smith",
      email: "Alice@Example.com",
      password: "StrongPassword1!",
      confirmPassword: "StrongPassword1!",
      role: "CUSTOMER",
    });

    expect(mockCreateUser).toHaveBeenCalledWith({
      email: "alice@example.com",
      password: "StrongPassword1!",
      displayName: "Alice Smith",
    });
    expect(mockCreateUserWithRole).toHaveBeenCalledWith({
      firebaseUid: "fb-cust-1",
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      role: "CUSTOMER",
    });
    expect(user.roles).toEqual(["CUSTOMER"]);
  });

  // Scenario 2: Provider registration
  it("registers a PROVIDER in Firebase and PostgreSQL", async () => {
    mockFindByEmail.mockResolvedValue(null);
    mockCreateUser.mockResolvedValue({ uid: "fb-prov-1" });
    mockCreateUserWithRole.mockResolvedValue({
      id: "db-prov-1",
      firebaseUid: "fb-prov-1",
      firstName: "Bob",
      lastName: "Builder",
      email: "bob@example.com",
      isActive: true,
      roles: ["PROVIDER"],
    });

    const user = await registerUser({
      firstName: "Bob",
      lastName: "Builder",
      email: "bob@example.com",
      password: "StrongPassword1!",
      confirmPassword: "StrongPassword1!",
      role: "PROVIDER",
    });

    expect(user.roles).toEqual(["PROVIDER"]);
    expect(mockCreateUserWithRole).toHaveBeenCalledWith(
      expect.objectContaining({ role: "PROVIDER" })
    );
  });

  // Partial failure cleanup
  it("deletes the Firebase account if PostgreSQL creation fails", async () => {
    mockFindByEmail.mockResolvedValue(null);
    mockCreateUser.mockResolvedValue({ uid: "fb-orphan-1" });
    mockCreateUserWithRole.mockRejectedValue(new Error("DB write failed"));
    mockDeleteUser.mockResolvedValue(undefined);

    await expect(
      registerUser({
        firstName: "Orphan",
        lastName: "Test",
        email: "orphan@example.com",
        password: "StrongPassword1!",
        confirmPassword: "StrongPassword1!",
        role: "CUSTOMER",
      })
    ).rejects.toThrow("DB write failed");

    expect(mockDeleteUser).toHaveBeenCalledWith("fb-orphan-1");
  });

  // Scenario 3: Duplicate email registration
  it("prevents duplicate email registration", async () => {
    mockFindByEmail.mockResolvedValue({
      id: "existing-1",
      firebaseUid: "fb-existing-1",
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      isActive: true,
      roles: ["CUSTOMER"],
    });

    await expect(
      registerUser({
        firstName: "Alice",
        lastName: "Smith",
        email: "alice@example.com",
        password: "StrongPassword1!",
        confirmPassword: "StrongPassword1!",
        role: "CUSTOMER",
      })
    ).rejects.toBeInstanceOf(ConflictError);

    expect(mockCreateUser).not.toHaveBeenCalled();
  });

  // Scenario 4: Invalid email
  it("rejects invalid email formats in registration, login, and forgot-password schemas", () => {
    expect(
      registerSchema.safeParse({
        firstName: "Alice",
        lastName: "Smith",
        email: "not-an-email",
        password: "StrongPassword1!",
        confirmPassword: "StrongPassword1!",
        role: "CUSTOMER",
      }).success
    ).toBe(false);

    expect(
      loginSchema.safeParse({ email: "bad@", password: "123" }).success
    ).toBe(false);

    expect(forgotPasswordSchema.safeParse({ email: "invalid" }).success).toBe(
      false
    );
  });

  // Scenario 5: Weak password
  it("rejects weak passwords", () => {
    const result = registerSchema.safeParse({
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      password: "weak",
      confirmPassword: "weak",
      role: "CUSTOMER",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === "password")).toBe(
        true
      );
    }
  });

  // Scenario 6: Password mismatch
  it("rejects mismatched password and confirmPassword", () => {
    const result = registerSchema.safeParse({
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      password: "StrongPassword1!",
      confirmPassword: "DifferentPassword1!",
      role: "CUSTOMER",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((i) => i.path[0] === "confirmPassword")
      ).toBe(true);
    }
  });

  // Scenario 14: Attempting ADMIN registration through public form / API
  it("rejects ADMIN role in public registration schema and API route", async () => {
    const parsed = registerSchema.safeParse({
      firstName: "Evil",
      lastName: "Admin",
      email: "evil@example.com",
      password: "StrongPassword1!",
      confirmPassword: "StrongPassword1!",
      role: "ADMIN",
    });
    expect(parsed.success).toBe(false);

    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "1.1.1.1" },
      body: JSON.stringify({
        firstName: "Evil",
        lastName: "Admin",
        email: "evil@example.com",
        password: "StrongPassword1!",
        confirmPassword: "StrongPassword1!",
        role: "ADMIN",
      }),
    });

    const res = await registerRoute(req);
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
    expect(mockCreateUser).not.toHaveBeenCalled();
  });

  // Scenario 7: Successful login & session cookie creation
  it("verifies ID token, loads PostgreSQL role, and sets HttpOnly session cookie", async () => {
    mockVerifyIdToken.mockResolvedValue({
      uid: "fb-cust-1",
      auth_time: Math.floor(Date.now() / 1000) - 5,
    });
    mockFindByUid.mockResolvedValue({
      id: "db-cust-1",
      firebaseUid: "fb-cust-1",
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      isActive: true,
      roles: ["CUSTOMER"],
    });
    mockCreateSessionCookie.mockResolvedValue("signed-session-cookie");

    const req = new NextRequest("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "1.1.1.2" },
      body: JSON.stringify({ idToken: "valid-firebase-id-token" }),
    });

    const res = await sessionRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.user.roles).toEqual(["CUSTOMER"]);
    expect(json.data.redirectTo).toBe("/customer");
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBe(
      "signed-session-cookie"
    );

    const cookieOpts = getSessionCookieOptions();
    expect(cookieOpts.httpOnly).toBe(true);
    expect(cookieOpts.sameSite).toBe("lax");
  });

  // Scenario 8: Incorrect password / invalid credentials
  it("returns generic error message for invalid credentials without leaking account existence", () => {
    expect(
      mapFirebaseClientAuthError({ code: "auth/wrong-password" })
    ).toBe("Invalid email or password.");
    expect(
      mapFirebaseClientAuthError({ code: "auth/user-not-found" })
    ).toBe("Invalid email or password.");
    expect(
      mapFirebaseClientAuthError({ code: "auth/invalid-credential" })
    ).toBe("Invalid email or password.");
  });

  it("rejects stale or invalid Firebase ID tokens when creating session", async () => {
    mockVerifyIdToken.mockRejectedValue(new Error("invalid token"));
    await expect(createSessionFromIdToken("bad-token")).rejects.toBeInstanceOf(
      UnauthorizedError
    );
  });

  // Scenario 9: Forgot password without account enumeration
  it("handles forgot-password safely even if Firebase throws auth/user-not-found", async () => {
    mockSendPasswordResetEmail.mockRejectedValueOnce({
      code: "auth/user-not-found",
    });

    await expect(
      sendFirebasePasswordReset("missing@example.com")
    ).resolves.toBeUndefined();
  });

  // Scenario 10: Successful logout & revoked session rejection
  it("revokes session tokens and clears session cookie on logout", async () => {
    mockCookiesGet.mockReturnValue({ value: "active-session-cookie" });
    mockVerifySessionCookie.mockResolvedValue({ sub: "fb-cust-1" });
    mockRevokeRefreshTokens.mockResolvedValue(undefined);

    const res = await logoutRoute();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.loggedOut).toBe(true);
    expect(mockRevokeRefreshTokens).toHaveBeenCalledWith("fb-cust-1");
    expect(res.cookies.get(SESSION_COOKIE_NAME)?.value).toBe("");

    await revokeSessionCookie("active-session-cookie");
  });

  // Scenario 11: Accessing protected routes without login
  it("blocks unauthenticated access to protected page guards and API routes", async () => {
    mockCookiesGet.mockReturnValue(undefined);

    await expect(requireAuth()).rejects.toThrow("NEXT_REDIRECT:/login");
    await expect(requireApiAuth()).rejects.toBeInstanceOf(UnauthorizedError);

    const res = await meRoute();
    expect(res.status).toBe(401);
  });

  it("rejects revoked or expired session cookies", async () => {
    mockVerifySessionCookie.mockRejectedValue(new Error("session revoked"));
    const user = await verifySessionAndLoadUser("revoked-cookie");
    expect(user).toBeNull();
  });

  // Scenario 12: CUSTOMER accessing PROVIDER routes
  it("prevents CUSTOMER from accessing PROVIDER routes", async () => {
    mockCookiesGet.mockReturnValue({ value: "cust-cookie" });
    mockVerifySessionCookie.mockResolvedValue({ uid: "fb-cust-1" });
    mockFindByUid.mockResolvedValue({
      id: "db-cust-1",
      firebaseUid: "fb-cust-1",
      firstName: "Alice",
      lastName: "Smith",
      email: "alice@example.com",
      isActive: true,
      roles: ["CUSTOMER"],
    });

    await expect(requireRole(["PROVIDER"])).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized"
    );
    await expect(requireApiRole(["PROVIDER"])).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });

  // Scenario 13: PROVIDER accessing ADMIN routes
  it("prevents PROVIDER from accessing ADMIN routes", async () => {
    mockCookiesGet.mockReturnValue({ value: "prov-cookie" });
    mockVerifySessionCookie.mockResolvedValue({ uid: "fb-prov-1" });
    mockFindByUid.mockResolvedValue({
      id: "db-prov-1",
      firebaseUid: "fb-prov-1",
      firstName: "Bob",
      lastName: "Builder",
      email: "bob@example.com",
      isActive: true,
      roles: ["PROVIDER"],
    });

    await expect(requireRole(["ADMIN"])).rejects.toThrow(
      "NEXT_REDIRECT:/unauthorized"
    );
    await expect(requireApiRole(["ADMIN"])).rejects.toBeInstanceOf(
      ForbiddenError
    );
  });
});
