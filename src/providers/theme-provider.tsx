"use client";

import React, { createContext, useContext, useSyncExternalStore, useCallback, useEffect } from "react";
import { STORAGE_KEYS } from "@/constants/storage";
import { storageService } from "@/lib/storage-service";

export type Theme = "dark" | "light";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const DEFAULT_THEME: Theme = "dark";
let clientTheme: Theme | null = null;
const listeners = new Set<() => void>();

function emitThemeChange() {
  for (const listener of listeners) {
    listener();
  }
}

function getClientTheme(): Theme {
  if (!clientTheme) {
    const stored = storageService.getItem(STORAGE_KEYS.THEME_PREFERENCE);
    clientTheme = stored === "dark" || stored === "light" ? stored : DEFAULT_THEME;
  }
  return clientTheme;
}

function getServerTheme(): Theme {
  return DEFAULT_THEME;
}

function subscribeTheme(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getClientTheme, getServerTheme);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
    }
  }, [theme]);

  const setTheme = useCallback((newTheme: Theme) => {
    storageService.setItem(STORAGE_KEYS.THEME_PREFERENCE, newTheme);
    clientTheme = newTheme;
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", newTheme);
    }
    emitThemeChange();
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(getClientTheme() === "dark" ? "light" : "dark");
  }, [setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
