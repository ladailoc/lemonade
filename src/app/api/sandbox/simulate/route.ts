import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const simulateRequestSchema = z.object({
  orderCode: z.string().trim().min(1).max(60),
  paymentCode: z.string().trim().min(1).max(60),
  transactionId: z.string().trim().min(6).max(120),
  amount: z.number().int().positive(),
  outcome: z.enum(["SUCCESS", "FAIL", "EXPIRE"]),
  failureReason: z.string().trim().max(255).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = simulateRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Dữ liệu mô phỏng thanh toán không hợp lệ.",
          },
        },
        {
          status: 400,
          headers: { "Cache-Control": "no-store, max-age=0" },
        }
      );
    }

    const simulatorKey = process.env.SIMULATOR_API_KEY;
    if (!simulatorKey) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "SANDBOX_DISABLED",
            message:
              "Môi trường mô phỏng Sandbox chưa được cấu hình khóa xác thực trên máy chủ frontend.",
          },
        },
        {
          status: 503,
          headers: { "Cache-Control": "no-store, max-age=0" },
        }
      );
    }

    const backendUrl = (
      process.env.BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:4000/api"
    ).replace(/\/+$/, "");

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
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "PROXY_ERROR",
          message: "Không thể kết nối đến máy chủ thanh toán Sandbox.",
        },
      },
      {
        status: 502,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }
}
