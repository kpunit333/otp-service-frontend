"use client";

import React, { createContext, useContext, useEffect, useCallback, useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/constants/storage";
import { authService } from "@/features/auth/services/auth-service";
import type { User } from "@/features/auth/types/auth";
import {
  AUTH_SESSION_EXPIRED_EVENT,
  ONE_WEEK_SECONDS,
  clearStoredAuthSession,
  clearStoredRefreshToken,
  decodeUserFromToken,
  ensureSessionRetentionWindow,
  getStoredAccessToken,
  getStoredRefreshToken,
  hasStoredAuthTokens,
  isAuthTokenValid,
  refreshAccessToken,
  setStoredAuthTokens,
} from "@/lib/auth-refresh";

export type { User };

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  signup: (params: { name: string; email: string; password: string; code?: string }) => Promise<{
    success: boolean;
    organization?: unknown;
    error?: string;
    message?: string;
  }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthSnapshot {
  user: User | null;
  isLoading: boolean;
}

const SERVER_SNAPSHOT: AuthSnapshot = { user: null, isLoading: true };
let clientSnapshot: AuthSnapshot | null = null;
const listeners = new Set<() => void>();

function emitAuthChange() {
  for (const listener of listeners) {
    listener();
  }
}

function readSessionCookie(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${STORAGE_KEYS.USER_SESSION}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return trimmed.slice(prefix.length);
      }
    }
  }
  return null;
}

function parseUserJson(raw: string | null): User | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed as User;
    }
  } catch {
    return null;
  }
  return null;
}

function persistUserSession(userObj: User): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_SESSION, JSON.stringify(userObj));
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== "undefined") {
    document.cookie = `${STORAGE_KEYS.USER_SESSION}=${encodeURIComponent(JSON.stringify(userObj))}; path=/; max-age=${ONE_WEEK_SECONDS}; SameSite=Lax`;
  }
}

function readUserFromStorage(): User | null {
  if (typeof window === "undefined") return null;
  const token = getStoredAccessToken();
  const refreshToken = getStoredRefreshToken();
  const storedRaw =
    (typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEYS.USER_SESSION) : null) ||
    readSessionCookie();

  const parsedUser =
    parseUserJson(storedRaw) ||
    decodeUserFromToken(token) ||
    decodeUserFromToken(refreshToken);

  if (token || refreshToken || parsedUser) {
    return parsedUser || { code: "", name: "Organization", status: "Active" };
  }
  return null;
}

function getClientSnapshot(): AuthSnapshot {
  if (!clientSnapshot) {
    clientSnapshot = {
      user: readUserFromStorage(),
      isLoading: false,
    };
  }
  return clientSnapshot;
}

function getServerSnapshot(): AuthSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribeAuthStore(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function setClientSnapshot(next: AuthSnapshot) {
  clientSnapshot = next;
  emitAuthChange();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeAuthStore,
    getClientSnapshot,
    getServerSnapshot
  );

  // Sync cookies, 1-week retention, background refresh, and cross-tab storage events
  useEffect(() => {
    const token = getStoredAccessToken();
    const refreshToken = getStoredRefreshToken();
    const currentUser = snapshot.user;

    if (currentUser) {
      persistUserSession(currentUser);
      setStoredAuthTokens(token, refreshToken);
      ensureSessionRetentionWindow();

      if (!isAuthTokenValid(token) && refreshToken) {
        void refreshAccessToken();
      }
    }

    const handleSessionExpired = () => {
      setClientSnapshot({ user: null, isLoading: false });
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (
        event.key === STORAGE_KEYS.AUTH_TOKEN ||
        event.key === STORAGE_KEYS.REFRESH_TOKEN ||
        event.key === STORAGE_KEYS.USER_SESSION ||
        event.key === null
      ) {
        if (!hasStoredAuthTokens() && !localStorage.getItem(STORAGE_KEYS.USER_SESSION)) {
          setClientSnapshot({ user: null, isLoading: false });
        } else {
          setClientSnapshot({ user: readUserFromStorage(), isLoading: false });
        }
      }
    };

    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [snapshot.user]);

  const login = useCallback(async (identifier: string, password: string) => {
    setClientSnapshot({ user: getClientSnapshot().user, isLoading: true });
    try {
      const res = await authService.authenticate({ identifier, password });

      if (res.success && res.user && res.token) {
        persistUserSession(res.user);
        setStoredAuthTokens(res.token, res.refreshToken);
        if (!res.refreshToken) {
          clearStoredRefreshToken();
        }
        setClientSnapshot({ user: res.user, isLoading: false });
        return { success: true, message: res.message };
      }

      setClientSnapshot({ user: getClientSnapshot().user, isLoading: false });
      return {
        success: false,
        error: res.error || "Authentication failed: missing valid access token",
      };
    } catch (err) {
      setClientSnapshot({ user: getClientSnapshot().user, isLoading: false });
      throw err;
    }
  }, []);

  const signup = useCallback(async (params: { name: string; email: string; password: string; code?: string }) => {
    try {
      const res = await authService.register(params);

      if (res.success) {
        return {
          success: true,
          organization: res.organization,
          message: res.message,
        };
      }

      return { success: false, error: res.error || "Failed to create organization" };
    } catch (err) {
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    clearStoredAuthSession({ emitEvent: false });
    setClientSnapshot({ user: null, isLoading: false });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: snapshot.user,
        isAuthenticated: !!snapshot.user,
        isLoading: snapshot.isLoading,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
