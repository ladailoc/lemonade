"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";

interface EditorialImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: "eager" | "lazy";
}

export function EditorialImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  width,
  height,
  loading = "lazy",
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-[#FAF1E4] flex flex-col items-center justify-center p-4 text-center text-[#5F4B41]"
      >
        <Sparkles className="w-7 h-7 text-[#9A5138] mb-2" strokeWidth={1.5} aria-hidden="true" />
        <span className="font-display text-lg font-semibold text-[#362720]">
          LEMONADE.
        </span>
        <span className="text-xs text-[#5F4B41] mt-1 line-clamp-2 max-w-[180px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      className={className}
      onError={() => setHasError(true)}
    />
  );
}
