import { NextRequest } from "next/server";
import { z } from "zod";
import {
  getBackendBaseUrl,
  getSessionCookieOptions,
  noStoreJson,
  validateCsrfOrigin,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

const registerBodySchema = z.object({
  email: z.string().trim().email("Địa chỉ email không hợp lệ."),
  password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự.").max(100),
  confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu."),
  fullName: z.string().trim().min(2, "Họ và tên phải có ít nhất 2 ký tự.").max(100),
  phone: z.string().trim().max(30).optional(),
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
    if (
      rawBody &&
      typeof rawBody === "object" &&
      !Array.isArray(rawBody) &&
      "role" in rawBody
    ) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "ROLE_FORBIDDEN_IN_REGISTER",
            message: "Không được phép chỉ định vai trò khi đăng ký tài khoản.",
          },
        },
        400
      );
    }

    const parsed = registerBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || "Thông tin đăng ký không hợp lệ.",
          },
        },
        400
      );
    }

    const backendRes = await fetch(`${getBackendBaseUrl()}/auth/register`, {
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
            code: "REGISTER_ERROR",
            message: "Đăng ký tài khoản không thành công.",
          },
        },
        backendRes.ok ? 502 : backendRes.status
      );
    }

    const response = noStoreJson({ user: data.user }, 201);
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
