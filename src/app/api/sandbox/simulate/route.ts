import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getBackendBaseUrl,
  NO_STORE_HEADERS,
  noStoreJson,
  SESSION_COOKIE_NAME,
  validateCsrfOrigin,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

const simulateRequestSchema = z.object({
  orderCode: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[A-Za-z0-9-]+$/, "Mã đơn hàng không hợp lệ."),
  paymentCode: z.string().trim().min(1).max(60),
  transactionId: z.string().trim().min(6).max(120),
  amount: z.number().int().positive(),
  outcome: z.enum(["SUCCESS", "FAIL", "EXPIRE"]),
  failureReason: z.string().trim().max(255).optional(),
});

async function verifyCallerAuthorization(
  backendUrl: string,
  orderCode: string,
  orderToken: string,
  sessionCookie: string
): Promise<
  | { authorized: true }
  | { authorized: false; status: number; code: string; message: string }
> {
  if (!orderToken && !sessionCookie) {
    return {
      authorized: false,
      status: 401,
      code: "MISSING_ORDER_AUTH",
      message: "Thiếu X-Order-Token hoặc phiên quản trị viên hợp lệ.",
    };
  }

  if (orderToken) {
    const orderRes = await fetch(
      `${backendUrl}/orders/${encodeURIComponent(orderCode)}`,
      {
        method: "GET",
        headers: {
          "X-Order-Token": orderToken,
        },
        cache: "no-store",
      }
    );

    if (orderRes.ok) {
      return { authorized: true };
    }

    if (!sessionCookie) {
      const errBody = await orderRes.json().catch(() => null);
      const status =
        orderRes.status === 401 || orderRes.status === 403 || orderRes.status === 404
          ? orderRes.status
          : 403;
      return {
        authorized: false,
        status,
        code: errBody?.error?.code || "INVALID_ORDER_TOKEN",
        message:
          errBody?.error?.message ||
          "Mã xác thực đơn hàng không hợp lệ hoặc đã hết hạn.",
      };
    }
  }

  if (sessionCookie) {
    const meRes = await fetch(`${backendUrl}/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${sessionCookie}`,
      },
      cache: "no-store",
    });

    if (!meRes.ok) {
      return {
        authorized: false,
        status: 401,
        code: "UNAUTHORIZED",
        message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
      };
    }

    const meData = await meRes.json().catch(() => null);
    if (meData?.user?.role === "ADMIN") {
      return { authorized: true };
    }

    return {
      authorized: false,
      status: 403,
      code: "FORBIDDEN",
      message: "Chỉ chủ đơn hàng có X-Order-Token hoặc quản trị viên mới được phép mô phỏng.",
    };
  }

  return {
    authorized: false,
    status: 401,
    code: "MISSING_ORDER_AUTH",
    message: "Thiếu thông tin xác thực để mô phỏng thanh toán.",
  };
}

export async function POST(request: NextRequest) {
  try {
    const csrf = validateCsrfOrigin(request, { force: true });
    if (!csrf.ok) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: csrf.code,
            message: csrf.message,
          },
        },
        csrf.status
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = simulateRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Dữ liệu mô phỏng thanh toán không hợp lệ.",
          },
        },
        400
      );
    }

    const orderToken = request.headers.get("x-order-token")?.trim() || "";
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim() || "";
    const backendUrl = getBackendBaseUrl();

    const authCheck = await verifyCallerAuthorization(
      backendUrl,
      parsed.data.orderCode,
      orderToken,
      sessionCookie
    );

    if (!authCheck.authorized) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: authCheck.code,
            message: authCheck.message,
          },
        },
        authCheck.status
      );
    }

    const simulatorKey = process.env.SIMULATOR_API_KEY?.trim();
    if (!simulatorKey) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "SANDBOX_DISABLED",
            message:
              "Môi trường mô phỏng Sandbox chưa được cấu hình khóa xác thực trên máy chủ frontend.",
          },
        },
        503
      );
    }

    const backendRes = await fetch(`${backendUrl}/sandbox/payments/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Simulator-Key": simulatorKey,
      },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });

    const data = await backendRes.json().catch(() => ({
      success: false,
      error: {
        code: "BACKEND_ERROR",
        message: "Không nhận được phản hồi hợp lệ từ máy chủ thanh toán.",
      },
    }));

    return NextResponse.json(data, {
      status: backendRes.status,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return noStoreJson(
      {
        success: false,
        error: {
          code: "PROXY_ERROR",
          message: "Không thể kết nối đến máy chủ thanh toán Sandbox.",
        },
      },
      502
    );
  }
}
