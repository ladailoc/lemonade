"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

interface UiOverlayContextValue {
  isOverlayOpen: boolean;
  setOverlayOpen: (id: string, open: boolean) => void;
}

const noopOverlayContext: UiOverlayContextValue = {
  isOverlayOpen: false,
  setOverlayOpen: () => {},
};

const UiOverlayContext = createContext<UiOverlayContextValue>(noopOverlayContext);

export function UiOverlayProvider({ children }: { children: React.ReactNode }) {
  const [activeIds, setActiveIds] = useState<string[]>([]);

  const setOverlayOpen = useCallback((id: string, open: boolean) => {
    setActiveIds((prev) => {
      const exists = prev.includes(id);
      if (open && !exists) return [...prev, id];
      if (!open && exists) return prev.filter((item) => item !== id);
      return prev;
    });
  }, []);

  const value = useMemo<UiOverlayContextValue>(
    () => ({
      isOverlayOpen: activeIds.length > 0,
      setOverlayOpen,
    }),
    [activeIds.length, setOverlayOpen]
  );

  return (
    <UiOverlayContext.Provider value={value}>{children}</UiOverlayContext.Provider>
  );
}

export function useUiOverlay(): UiOverlayContextValue {
  return useContext(UiOverlayContext);
}
