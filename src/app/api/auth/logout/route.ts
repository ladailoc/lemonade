import { NextRequest } from "next/server";
import {
  getBackendBaseUrl,
  getClearedSessionCookieOptions,
  noStoreJson,
  SESSION_COOKIE_NAME,
  validateCsrfOrigin,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const csrf = validateCsrfOrigin(request, { force: true });
    if (!csrf.ok) {
      return noStoreJson(
        {
          success: false,
          error: { code: csrf.code, message: csrf.message },
        },
        csrf.status
      );
    }

    const sessionToken =
      request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim() || "";
    const rawBody = await request.json().catch(() => ({}));
    const allDevices = Boolean(
      rawBody && typeof rawBody === "object" && "allDevices" in rawBody && rawBody.allDevices
    );

    if (sessionToken) {
      await fetch(`${getBackendBaseUrl()}/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ allDevices }),
        cache: "no-store",
      }).catch(() => null);
    }

    const response = noStoreJson({ success: true }, 200);
    response.cookies.set({
      ...getClearedSessionCookieOptions(),
      value: "",
    });
    return response;
  } catch {
    const response = noStoreJson({ success: true }, 200);
    response.cookies.set({
      ...getClearedSessionCookieOptions(),
      value: "",
    });
    return response;
  }
}
