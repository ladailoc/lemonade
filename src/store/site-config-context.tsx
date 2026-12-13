"use client";

import React, { createContext, useContext } from "react";
import { SITE_CONFIG_FALLBACK, type SiteConfig } from "@/config/site-config";

const SiteConfigContext = createContext<SiteConfig>(SITE_CONFIG_FALLBACK);

export function SiteConfigProvider({
  config,
  children,
}: {
  config: SiteConfig;
  children: React.ReactNode;
}) {
  return (
    <SiteConfigContext.Provider value={config}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig(): SiteConfig {
  return useContext(SiteConfigContext);
}
