import { NextRequest, NextResponse } from "next/server";
import {
  buildProxyHeaders,
  extractProxySubpathFromUrl,
  getBackendBaseUrl,
  hasUnsafePathSegment,
  matchProxyAllowlist,
  NO_STORE_HEADERS,
  normalizeAndValidateProxyPath,
  noStoreJson,
  SESSION_COOKIE_NAME,
  validateCsrfOrigin,
} from "@/lib/bff-security";

export const dynamic = "force-dynamic";

type ProxyRouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handleProxy(request: NextRequest, context: ProxyRouteContext) {
  try {
    const csrf = validateCsrfOrigin(request);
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

    const { path: pathSegments } = await context.params;
    if (hasUnsafePathSegment(pathSegments)) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "INVALID_PROXY_PATH",
            message: "Đường dẫn proxy chứa ký tự hoặc chuỗi điều hướng không hợp lệ.",
          },
        },
        400
      );
    }
    const rawSubpath = extractProxySubpathFromUrl(request.url, pathSegments);
    const pathCheck = normalizeAndValidateProxyPath(rawSubpath);
    if (!pathCheck.ok) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: pathCheck.code,
            message: pathCheck.message,
          },
        },
        pathCheck.status
      );
    }

    const allowCheck = matchProxyAllowlist(request.method, pathCheck.apiPath);
    if (!allowCheck.allowed) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: allowCheck.code,
            message: allowCheck.message,
          },
        },
        allowCheck.status
      );
    }

    const sessionToken =
      request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim() || "";
    if (allowCheck.requiresAuth && !sessionToken) {
      return noStoreJson(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Vui lòng đăng nhập để tiếp tục.",
          },
        },
        401
      );
    }

    const backendUrl = getBackendBaseUrl();
    const search = request.nextUrl.search || "";
    const targetUrl = `${backendUrl}${pathCheck.backendSubpath}${search}`;
    const headers = buildProxyHeaders(request.headers, sessionToken);

    let body: string | undefined;
    if (request.method !== "GET" && request.method !== "HEAD") {
      const rawText = await request.text();
      if (rawText.length > 0) {
        body = rawText;
        if (!headers["Content-Type"]) {
          headers["Content-Type"] = "application/json";
        }
      }
    }

    const backendRes = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });

    const contentType = backendRes.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const jsonBody = await backendRes.json().catch(() => ({
        success: false,
        error: {
          code: "BACKEND_ERROR",
          message: "Không nhận được phản hồi JSON hợp lệ từ máy chủ.",
        },
      }));
      return NextResponse.json(jsonBody, {
        status: backendRes.status,
        headers: NO_STORE_HEADERS,
      });
    }

    const textBody = await backendRes.text();
    return new NextResponse(textBody, {
      status: backendRes.status,
      headers: {
        ...NO_STORE_HEADERS,
        ...(contentType ? { "Content-Type": contentType } : {}),
      },
    });
  } catch {
    return noStoreJson(
      {
        success: false,
        error: {
          code: "PROXY_ERROR",
          message: "Không thể kết nối đến máy chủ LEMONADE.",
        },
      },
      502
    );
  }
}

export async function GET(request: NextRequest, context: ProxyRouteContext) {
  return handleProxy(request, context);
}

export async function POST(request: NextRequest, context: ProxyRouteContext) {
  return handleProxy(request, context);
}

export async function PUT(request: NextRequest, context: ProxyRouteContext) {
  return handleProxy(request, context);
}

export async function PATCH(request: NextRequest, context: ProxyRouteContext) {
  return handleProxy(request, context);
}

export async function DELETE(request: NextRequest, context: ProxyRouteContext) {
  return handleProxy(request, context);
}
