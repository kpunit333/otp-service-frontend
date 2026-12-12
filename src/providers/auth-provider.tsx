"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { STORAGE_KEYS } from "@/constants/storage";
import { authService } from "@/features/auth/services/auth-service";
import {
  AUTH_SESSION_EXPIRED_EVENT,
  clearStoredAuthSession,
  clearStoredRefreshToken,
  getStoredAccessToken,
  getStoredRefreshToken,
  isAuthTokenValid,
  refreshAccessToken,
  setStoredAuthTokens,
} from "@/lib/auth-refresh";

export interface User {
  id?: number | string;
  organizationId?: number | string;
  organization_id?: number | string;
  code: string;
  name: string;
  email?: string;
  status: string;
}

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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore stored session upon mount only when a valid auth token exists (or can be refreshed)
  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.USER_SESSION);
        const token = getStoredAccessToken();
        const refreshToken = getStoredRefreshToken();

        if (!stored) {
          if (token || refreshToken) {
            clearStoredAuthSession({ emitEvent: false });
          }
          if (isMounted) setUser(null);
          return;
        }

        let parsedUser: User | null = null;
        try {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === "object") {
            parsedUser = parsed as User;
          }
        } catch {
          parsedUser = null;
        }

        if (!parsedUser) {
          clearStoredAuthSession({ emitEvent: false });
          if (isMounted) setUser(null);
          return;
        }

        if (isAuthTokenValid(token)) {
          setStoredAuthTokens(token, refreshToken);
          if (isMounted) setUser(parsedUser);
          return;
        }

        if (refreshToken) {
          const refreshedToken = await refreshAccessToken();
          if (isAuthTokenValid(refreshedToken)) {
            if (isMounted) setUser(parsedUser);
            return;
          }
        }

        clearStoredAuthSession({ emitEvent: false });
        if (isMounted) setUser(null);
      } catch (e) {
        console.error("Failed to restore auth session:", e);
        clearStoredAuthSession({ emitEvent: false });
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // Clear React session state when token refresh fails or auth storage is cleared
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (
        event.key === STORAGE_KEYS.AUTH_TOKEN ||
        event.key === STORAGE_KEYS.USER_SESSION ||
        event.key === null
      ) {
        const currentToken = getStoredAccessToken();
        const currentSession = localStorage.getItem(STORAGE_KEYS.USER_SESSION);
        if (!isAuthTokenValid(currentToken) || !currentSession) {
          setUser(null);
        }
      }
    };

    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
    window.addEventListener("storage", handleStorageChange);
    return () => {
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await authService.authenticate({ identifier, password });

      if (res.success && res.user && isAuthTokenValid(res.token)) {
        setUser(res.user);
        localStorage.setItem(STORAGE_KEYS.USER_SESSION, JSON.stringify(res.user));
        if (typeof document !== "undefined") {
          document.cookie = `${STORAGE_KEYS.USER_SESSION}=${encodeURIComponent(JSON.stringify(res.user))}; path=/; max-age=604800; SameSite=Lax`;
        }
        setStoredAuthTokens(res.token, res.refreshToken);
        if (!res.refreshToken) {
          clearStoredRefreshToken();
        }
        return { success: true, message: res.message };
      }

      clearStoredAuthSession({ emitEvent: false });
      setUser(null);
      return {
        success: false,
        error: res.error || "Authentication failed: missing valid access token",
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signup = useCallback(async (params: { name: string; email: string; password: string; code?: string }) => {
    setIsLoading(true);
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
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    clearStoredAuthSession({ emitEvent: false });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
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
