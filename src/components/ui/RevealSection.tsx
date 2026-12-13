"use client";

import React, { useEffect, useRef, useState } from "react";

interface RevealSectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  immediate?: boolean;
}

export function RevealSection({
  children,
  className = "",
  id,
  immediate = false,
  ...ariaProps
}: RevealSectionProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      setVisible(true);
      return;
    }

    if (typeof window === "undefined") {
      setVisible(true);
      return;
    }

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(el);

    // Safety guarantee: never leave any section trapped at opacity: 0
    const fallbackTimer = setTimeout(() => {
      setVisible(true);
    }, 1200);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, [immediate]);

  return (
    <section
      ref={ref}
      id={id}
      data-reveal={visible ? "visible" : "hidden"}
      className={className}
      {...ariaProps}
    >
      {children}
    </section>
  );
}
