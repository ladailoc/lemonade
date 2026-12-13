import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, RotateCw } from "lucide-react";

type BannerTone = "info" | "success" | "warning" | "error";

const TONE_CLASSES: Record<BannerTone, string> = {
  info: "bg-[#EBF4FA] text-[#22577A] border-[#A6CBE3]",
  success: "bg-[#EAF5EE] text-[#1E6B47] border-[#A9D7BF]",
  warning: "bg-[#FDF3DF] text-[#8C530A] border-[#E9C47A]",
  error: "bg-[#FCECEC] text-[#A62B2B] border-[#E8ACAC]",
};

export function StatusBanner({
  tone,
  title,
  message,
  onRetry,
  retryLabel = "Thử lại",
  className = "",
}: {
  tone: BannerTone;
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}) {
  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "warning"
        ? AlertTriangle
        : tone === "error"
          ? AlertCircle
          : Info;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`rounded-lg border px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${TONE_CLASSES[tone]} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        <div className="min-w-0">
          {title ? <p className="font-semibold">{title}</p> : null}
          <p className="leading-relaxed break-anywhere">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-current px-3 py-1.5 text-xs font-semibold shrink-0 hover:opacity-85 transition-opacity min-h-[36px] cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      ) : null}
    </div>
  );
}

export function ColdStartNotice({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <StatusBanner
      tone="info"
      message="Máy chủ đang khởi động lại, vui lòng chờ thêm vài giây..."
      className="mb-4"
    />
  );
}
