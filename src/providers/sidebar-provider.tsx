"use client";

import React, { createContext, useContext, useSyncExternalStore, useCallback } from "react";

interface SidebarContextType {
  isCollapsed: boolean;
  isMounted: boolean;
  toggleSidebar: () => void;
  setIsCollapsed: (collapsed: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

const STORAGE_KEY = "otp_sidebar_collapsed";

interface SidebarSnapshot {
  isCollapsed: boolean;
  isMounted: boolean;
}

const SERVER_SNAPSHOT: SidebarSnapshot = { isCollapsed: false, isMounted: false };
let clientSnapshot: SidebarSnapshot | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  for (const l of listeners) l();
}

function persistSidebarCookie(collapsed: boolean) {
  if (typeof document !== "undefined") {
    document.cookie = `${STORAGE_KEY}=${String(collapsed)}; path=/; max-age=31536000; SameSite=Lax`;
  }
}

function getClientSnapshot(): SidebarSnapshot {
  if (!clientSnapshot) {
    let savedCollapsed = false;
    try {
      savedCollapsed = localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      savedCollapsed = false;
    }
    clientSnapshot = { isCollapsed: savedCollapsed, isMounted: true };
  }
  return clientSnapshot;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getClientSnapshot, () => SERVER_SNAPSHOT);

  const setIsCollapsed = useCallback((collapsed: boolean) => {
    persistSidebarCookie(collapsed);
    try {
      localStorage.setItem(STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore storage errors
    }
    clientSnapshot = { isCollapsed: collapsed, isMounted: true };
    emitChange();
  }, []);

  const toggleSidebar = useCallback(() => {
    const next = !getClientSnapshot().isCollapsed;
    setIsCollapsed(next);
  }, [setIsCollapsed]);

  return (
    <SidebarContext.Provider
      value={{
        isCollapsed: snapshot.isCollapsed,
        isMounted: snapshot.isMounted,
        toggleSidebar,
        setIsCollapsed,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}
