import { NextRequest } from "next/server";
import { z } from "zod";
import {
  getBackendBaseUrl,
  getClearedSessionCookieOptions,
  getSessionCookieOptions,
  noStoreJson,
  SESSION_COOKIE_NAME,
  validateCsrfOrigin,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

const changePasswordBodySchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại."),
  newPassword: z.string().min(8, "Mật khẩu mới phải có ít nhất 8 ký tự.").max(100),
  confirmNewPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới."),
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

    const sessionToken =
      request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim() || "";
    if (!sessionToken) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Vui lòng đăng nhập để đổi mật khẩu.",
          },
        },
        401
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = changePasswordBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message:
              parsed.error.issues[0]?.message || "Thông tin đổi mật khẩu không hợp lệ.",
          },
        },
        400
      );
    }

    const backendRes = await fetch(`${getBackendBaseUrl()}/auth/change-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });

    const data = await backendRes.json().catch(() => null);
    if (!backendRes.ok) {
      const response = noStoreJson(
        data || {
          success: false,
          error: {
            code: "CHANGE_PASSWORD_ERROR",
            message: "Không thể đổi mật khẩu lúc này.",
          },
        },
        backendRes.status
      );
      if (
        backendRes.status === 401 &&
        data?.error?.code !== "INVALID_CURRENT_PASSWORD"
      ) {
        response.cookies.set({
          ...getClearedSessionCookieOptions(),
          value: "",
        });
      }
      return response;
    }

    if (data?.accessToken) {
      const response = noStoreJson(
        {
          message: data.message || "Đổi mật khẩu thành công.",
          requiresReLogin: false,
        },
        200
      );
      response.cookies.set({
        ...getSessionCookieOptions(),
        value: String(data.accessToken),
      });
      return response;
    }

    const response = noStoreJson(
      {
        message:
          data?.message || "Đổi mật khẩu thành công. Vui lòng đăng nhập lại.",
        requiresReLogin: true,
      },
      200
    );
    response.cookies.set({
      ...getClearedSessionCookieOptions(),
      value: "",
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
