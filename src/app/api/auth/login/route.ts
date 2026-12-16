import { NextRequest } from "next/server";
import { z } from "zod";
import {
  getBackendBaseUrl,
  getSessionCookieOptions,
  noStoreJson,
  validateCsrfOrigin,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

const loginBodySchema = z.object({
  email: z.string().trim().email("Địa chỉ email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu.").max(100),
});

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

    const rawBody = await request.json().catch(() => null);
    const parsed = loginBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || "Thông tin đăng nhập không hợp lệ.",
          },
        },
        400
      );
    }

    const backendRes = await fetch(`${getBackendBaseUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });

    const data = await backendRes.json().catch(() => null);
    if (!backendRes.ok || !data?.accessToken || !data?.user) {
      return noStoreJson(
        data || {
          success: false,
          error: {
            code: "AUTH_ERROR",
            message: "Đăng nhập không thành công.",
          },
        },
        backendRes.ok ? 502 : backendRes.status
      );
    }

    const response = noStoreJson({ user: data.user }, 200);
    response.cookies.set({
      ...getSessionCookieOptions(),
      value: String(data.accessToken),
    });
    return response;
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
