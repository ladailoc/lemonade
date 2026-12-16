import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  buildProxyHeaders,
  matchProxyAllowlist,
  normalizeAndValidateProxyPath,
  SESSION_COOKIE_NAME,
  validateCsrfOrigin,
} from "@/lib/bff-security";
import { POST as simulatePost } from "@/app/api/sandbox/simulate/route";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as changePasswordPost } from "@/app/api/auth/change-password/route";
import {
  GET as proxyGet,
  POST as proxyPost,
} from "@/app/api/proxy/[...path]/route";

describe("BFF Security — Path Normalization & Allowlist (TC66)", () => {
  it("normalizes valid paths and rejects traversal / encoded bypasses with 400 INVALID_PROXY_PATH", () => {
    const ok = normalizeAndValidateProxyPath("/account/profile");
    expect(ok).toEqual({
      ok: true,
      apiPath: "/api/account/profile",
      backendSubpath: "/account/profile",
    });

    const badPaths = [
      "",
      "/",
      "/account/../admin/users",
      "/account/%2e%2e/orders",
      "/account/%2E%2E/orders",
      "/account/./profile",
      "/account//profile",
      "/account\\profile",
      "/account/profile%00.json",
      "/account/profile%2fextra",
      "/account/profile?inject=1",
      "/account/profile#frag",
    ];

    for (const bad of badPaths) {
      const res = normalizeAndValidateProxyPath(bad);
      expect(res.ok, `Expected failure for path: ${bad}`).toBe(false);
      if (!res.ok) {
        expect(res.status).toBe(400);
        expect(res.code).toBe("INVALID_PROXY_PATH");
      }
    }
  });

  it("enforces exact HTTP Method + Regex Path allowlist and rejects others with 403 PROXY_ROUTE_FORBIDDEN", () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";

    expect(matchProxyAllowlist("GET", "/api/account/profile")).toEqual({
      allowed: true,
      requiresAuth: true,
    });
    expect(matchProxyAllowlist("PATCH", "/api/account/profile")).toEqual({
      allowed: true,
      requiresAuth: true,
    });
    expect(matchProxyAllowlist("GET", "/api/account/orders/LMN-20261215-AB12CD")).toEqual({
      allowed: true,
      requiresAuth: true,
    });
    expect(matchProxyAllowlist("POST", "/api/orders")).toEqual({
      allowed: true,
      requiresAuth: false,
    });
    expect(matchProxyAllowlist("POST", "/api/cart/validate")).toEqual({
      allowed: true,
      requiresAuth: false,
    });
    expect(matchProxyAllowlist("POST", "/api/coupons/validate")).toEqual({
      allowed: true,
      requiresAuth: false,
    });
    expect(matchProxyAllowlist("PUT", `/api/wishlist/${uuid}`)).toEqual({
      allowed: true,
      requiresAuth: true,
    });
    expect(matchProxyAllowlist("POST", "/api/products/son-kem-li/reviews")).toEqual({
      allowed: true,
      requiresAuth: true,
    });
    expect(matchProxyAllowlist("POST", "/api/orders/LMN-20261215-AB12CD/reorder-preview")).toEqual({
      allowed: true,
      requiresAuth: false,
    });
    expect(matchProxyAllowlist("POST", `/api/chat/conversations/${uuid}/claim`)).toEqual({
      allowed: true,
      requiresAuth: true,
    });
    expect(matchProxyAllowlist("GET", "/api/admin/overview")).toEqual({
      allowed: true,
      requiresAuth: true,
    });

    const forbiddenCases: Array<[string, string]> = [
      ["DELETE", "/api/account/profile"],
      ["GET", "/api/orders"],
      ["DELETE", "/api/orders"],
      ["POST", "/api/internal/jobs/expire-payments"],
      ["POST", "/api/sandbox/payments/simulate"],
      ["POST", "/api/auth/login"],
      ["GET", "/api/account/addresses/not-a-uuid"],
      ["GET", "/api/unknown/endpoint"],
    ];

    for (const [method, path] of forbiddenCases) {
      const res = matchProxyAllowlist(method, path);
      expect(res.allowed, `Expected 403 for ${method} ${path}`).toBe(false);
      if (!res.allowed) {
        expect(res.status).toBe(403);
        expect(res.code).toBe("PROXY_ROUTE_FORBIDDEN");
      }
    }
  });
});

describe("BFF Security — CSRF Origin Check & Header Stripping (TC67)", () => {
  it("allows safe GET without Origin and validates Origin/Referer on mutating requests", () => {
    expect(validateCsrfOrigin({ method: "GET", headers: new Headers() })).toEqual({ ok: true });

    expect(
      validateCsrfOrigin({
        method: "POST",
        headers: new Headers({ origin: "http://localhost:3000" }),
      })
    ).toEqual({ ok: true });

    expect(
      validateCsrfOrigin({
        method: "PATCH",
        headers: new Headers({ referer: "http://127.0.0.1:3000/account" }),
      })
    ).toEqual({ ok: true });

    const crossOrigin = validateCsrfOrigin({
      method: "POST",
      headers: new Headers({ origin: "https://evil.example.com" }),
    });
    expect(crossOrigin.ok).toBe(false);
    if (!crossOrigin.ok) {
      expect(crossOrigin.status).toBe(403);
      expect(crossOrigin.code).toBe("CSRF_ORIGIN_MISMATCH");
    }

    const missingOrigin = validateCsrfOrigin({
      method: "DELETE",
      headers: new Headers(),
    });
    expect(missingOrigin.ok).toBe(false);
  });

  it("strips dangerous headers and injects Authorization from session cookie", () => {
    const incoming = new Headers({
      "Content-Type": "application/json",
      "Idempotency-Key": "11111111-1111-4111-8111-111111111111",
      "X-Order-Token": "order-tok-123",
      "X-Chat-Token": "chat-tok-456",
      "X-Simulator-Key": "forged-sim-key",
      "X-Cron-Secret": "forged-cron",
      "X-User-Id": "forged-user",
      Authorization: "Bearer forged-client-jwt",
      Cookie: "lemonade_session=raw-cookie",
    });

    const forwarded = buildProxyHeaders(incoming, "server-jwt-xyz");
    expect(forwarded).toEqual({
      "Content-Type": "application/json",
      "Idempotency-Key": "11111111-1111-4111-8111-111111111111",
      "X-Order-Token": "order-tok-123",
      "X-Chat-Token": "chat-tok-456",
      Authorization: "Bearer server-jwt-xyz",
    });
    expect(forwarded["X-Simulator-Key"]).toBeUndefined();
    expect(forwarded["X-Cron-Secret"]).toBeUndefined();
    expect(forwarded["X-User-Id"]).toBeUndefined();
    expect(forwarded["Cookie"]).toBeUndefined();
  });
});

describe("/api/sandbox/simulate Guard (TC87)", () => {
  const originalSimulatorKey = process.env.SIMULATOR_API_KEY;
  const originalBackendUrl = process.env.BACKEND_API_URL;

  beforeEach(() => {
    process.env.SIMULATOR_API_KEY = ["super", "secret", "sim", "key"].join("-");
    process.env.BACKEND_API_URL = "http://localhost:4000/api";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env.SIMULATOR_API_KEY = originalSimulatorKey;
    process.env.BACKEND_API_URL = originalBackendUrl;
  });

  const validPayload = {
    orderCode: "LMN-20261215-TEST01",
    paymentCode: "PAY-TEST-001",
    transactionId: "SBX-TX-123456",
    amount: 299000,
    outcome: "SUCCESS",
  };

  it("rejects cross-origin requests and unauthenticated callers without calling simulator", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const csrfReq = new NextRequest("http://localhost:3000/api/sandbox/simulate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://attacker.example.com",
      },
      body: JSON.stringify(validPayload),
    });
    const csrfRes = await simulatePost(csrfReq);
    expect(csrfRes.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();

    const unauthReq = new NextRequest("http://localhost:3000/api/sandbox/simulate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify(validPayload),
    });
    const unauthRes = await simulatePost(unauthReq);
    expect(unauthRes.status).toBe(401);
    const unauthBody = await unauthRes.json();
    expect(unauthBody.error.code).toBe("MISSING_ORDER_AUTH");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("verifies X-Order-Token with backend before attaching X-Simulator-Key", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: "INVALID_ORDER_TOKEN", message: "Token không hợp lệ" },
          }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        )
      );

    const badTokenReq = new NextRequest("http://localhost:3000/api/sandbox/simulate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        "X-Order-Token": "wrong-token",
      },
      body: JSON.stringify(validPayload),
    });
    const badRes = await simulatePost(badTokenReq);
    expect(badRes.status).toBe(403);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]?.[0]).toContain("/orders/LMN-20261215-TEST01");

    fetchSpy.mockReset();
    fetchSpy
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ order: { orderCode: validPayload.orderCode } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ order: { paymentStatus: "PAID" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const goodReq = new NextRequest("http://localhost:3000/api/sandbox/simulate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        "X-Order-Token": "valid-order-token",
      },
      body: JSON.stringify(validPayload),
    });
    const goodRes = await simulatePost(goodReq);
    expect(goodRes.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const secondCallInit = fetchSpy.mock.calls[1]?.[1] as RequestInit;
    expect((secondCallInit.headers as Record<string, string>)["X-Simulator-Key"]).toBe(
      "super-secret-sim-key"
    );
  });

  it("allows Admin session cookie and rejects non-admin Customer session cookie", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: { id: "u1", role: "CUSTOMER" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const custReq = new NextRequest("http://localhost:3000/api/sandbox/simulate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Cookie: `${SESSION_COOKIE_NAME}=customer-jwt`,
      },
      body: JSON.stringify(validPayload),
    });
    const custRes = await simulatePost(custReq);
    expect(custRes.status).toBe(403);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    fetchSpy.mockReset();
    fetchSpy
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: { id: "a1", role: "ADMIN" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ order: { paymentStatus: "PAID" } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const adminReq = new NextRequest("http://localhost:3000/api/sandbox/simulate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Cookie: `${SESSION_COOKIE_NAME}=admin-jwt`,
      },
      body: JSON.stringify(validPayload),
    });
    const adminRes = await simulatePost(adminReq);
    expect(adminRes.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("Auth BFF Routes (/api/auth/register & /api/auth/login)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects role field on register with 400 ROLE_FORBIDDEN_IN_REGISTER (TC59)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        email: "attacker@example.com",
        password: "Password123!",
        confirmPassword: "Password123!",
        fullName: "Attacker",
        role: "ADMIN",
      }),
    });

    const res = await registerPost(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("ROLE_FORBIDDEN_IN_REGISTER");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sets HttpOnly lemonade_session cookie on login and omits accessToken from body (TC60)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          user: {
            id: "u-1",
            email: "minh@example.com",
            fullName: "Minh Anh",
            phone: "0912345678",
            role: "CUSTOMER",
          },
          accessToken: ["jwt", "secret", "token", "value"].join("-"),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        email: "minh@example.com",
        password: "Password123!",
      }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.email).toBe("minh@example.com");
    expect(body.accessToken).toBeUndefined();

    const setCookieHeader = res.headers.get("set-cookie") || "";
    expect(setCookieHeader).toContain(`${SESSION_COOKIE_NAME}=jwt-secret-token-value`);
    expect(setCookieHeader.toLowerCase()).toContain("httponly");
    expect(setCookieHeader.toLowerCase()).toContain("samesite=lax");
  });

  it("clears stale cookie on 401 in GET /api/auth/me and clears cookie on logout", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    );

    const meReq = new NextRequest("http://localhost:3000/api/auth/me", {
      method: "GET",
      headers: { Cookie: `${SESSION_COOKIE_NAME}=stale-jwt` },
    });
    const meRes = await meGet(meReq);
    expect(meRes.status).toBe(200);
    expect(await meRes.json()).toEqual({ user: null });
    expect((meRes.headers.get("set-cookie") || "").toLowerCase()).toContain("max-age=0");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const logoutReq = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Cookie: `${SESSION_COOKIE_NAME}=active-jwt`,
      },
      body: JSON.stringify({ allDevices: true }),
    });
    const logoutRes = await logoutPost(logoutReq);
    expect(logoutRes.status).toBe(200);
    expect((logoutRes.headers.get("set-cookie") || "").toLowerCase()).toContain("max-age=0");
  });

  it("requires cookie on /api/auth/change-password and refreshes or clears cookie on success", async () => {
    const unauthReq = new NextRequest("http://localhost:3000/api/auth/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        currentPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
        confirmNewPassword: "NewPassword123!",
      }),
    });
    const unauthRes = await changePasswordPost(unauthReq);
    expect(unauthRes.status).toBe(401);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Đổi mật khẩu thành công." }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    const okReq = new NextRequest("http://localhost:3000/api/auth/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Cookie: `${SESSION_COOKIE_NAME}=old-jwt`,
      },
      body: JSON.stringify({
        currentPassword: "OldPassword123!",
        newPassword: "NewPassword123!",
        confirmNewPassword: "NewPassword123!",
      }),
    });
    const okRes = await changePasswordPost(okReq);
    expect(okRes.status).toBe(200);
    expect((okRes.headers.get("set-cookie") || "").toLowerCase()).toContain("max-age=0");
  });
});

describe("BFF Proxy Route (/api/proxy/[...path])", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks traversal (400), forbidden routes (403), unauthenticated account access (401), and forwards safe headers", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const traversalReq = new NextRequest("http://localhost:3000/api/proxy/account/%2e%2e/admin", {
      method: "GET",
    });
    const traversalRes = await proxyGet(traversalReq, {
      params: Promise.resolve({ path: ["account", "..", "admin"] }),
    });
    expect(traversalRes.status).toBe(400);
    expect((await traversalRes.json()).error.code).toBe("INVALID_PROXY_PATH");

    const forbiddenReq = new NextRequest(
      "http://localhost:3000/api/proxy/internal/jobs/expire-payments",
      {
        method: "POST",
        headers: { Origin: "http://localhost:3000" },
      }
    );
    const forbiddenRes = await proxyPost(forbiddenReq, {
      params: Promise.resolve({ path: ["internal", "jobs", "expire-payments"] }),
    });
    expect(forbiddenRes.status).toBe(403);
    expect((await forbiddenRes.json()).error.code).toBe("PROXY_ROUTE_FORBIDDEN");

    const guestAccountReq = new NextRequest("http://localhost:3000/api/proxy/account/profile", {
      method: "GET",
    });
    const guestAccountRes = await proxyGet(guestAccountReq, {
      params: Promise.resolve({ path: ["account", "profile"] }),
    });
    expect(guestAccountRes.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ order: { orderCode: "LMN-123" } }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );

    const orderReq = new NextRequest("http://localhost:3000/api/proxy/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        "Idempotency-Key": "idem-123",
        "X-Simulator-Key": "hack-attempt",
        "X-User-Id": "forged-id",
        Cookie: `${SESSION_COOKIE_NAME}=member-jwt-123`,
      },
      body: JSON.stringify({ mode: "cart" }),
    });

    const orderRes = await proxyPost(orderReq, {
      params: Promise.resolve({ path: ["orders"] }),
    });
    expect(orderRes.status).toBe(201);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const forwardedHeaders = (fetchSpy.mock.calls[0]?.[1] as RequestInit).headers as Record<
      string,
      string
    >;
    expect(forwardedHeaders["Authorization"]).toBe("Bearer member-jwt-123");
    expect(forwardedHeaders["Idempotency-Key"]).toBe("idem-123");
    expect(forwardedHeaders["X-Simulator-Key"]).toBeUndefined();
    expect(forwardedHeaders["X-User-Id"]).toBeUndefined();
  });
});
