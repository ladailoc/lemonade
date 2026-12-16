import { NextRequest } from "next/server";
import {
  getBackendBaseUrl,
  getClearedSessionCookieOptions,
  noStoreJson,
  SESSION_COOKIE_NAME,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sessionToken =
    request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim() || "";

  if (!sessionToken) {
    return noStoreJson({ user: null }, 200);
  }

  try {
    const backendRes = await fetch(`${getBackendBaseUrl()}/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: "no-store",
    });

    if (backendRes.status === 401 || backendRes.status === 403) {
      const response = noStoreJson({ user: null }, 200);
      response.cookies.set({
        ...getClearedSessionCookieOptions(),
        value: "",
      });
      return response;
    }

    if (!backendRes.ok) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "BACKEND_ERROR",
            message: "Không thể xác minh phiên đăng nhập lúc này.",
          },
        },
        backendRes.status
      );
    }

    const data = await backendRes.json().catch(() => null);
    return noStoreJson({ user: data?.user ?? null }, 200);
  } catch {
    return noStoreJson(
      {
        success: false,
        error: {
          code: "PROXY_ERROR",
          message: "Không thể kết nối đến máy chủ xác thực.",
        },
      },
      502
    );
  }
}
