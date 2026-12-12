import { API_ENDPOINTS, DEFAULT_TIMEOUT_MS } from "@/constants/api";
import { STORAGE_KEYS } from "@/constants/storage";

export const AUTH_SESSION_EXPIRED_EVENT = "auth:session-expired";

const COOKIE_MAX_AGE_SECONDS = 604800;

let inFlightRefresh: Promise<string | null> | null = null;

function setAuthCookie(key: string, value: string, maxAgeSeconds = COOKIE_MAX_AGE_SECONDS): void {
  if (typeof document === "undefined") return;
  document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

function clearAuthCookie(key: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${key}=; path=/; max-age=0; SameSite=Lax`;
}

function normalizeTokenString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "null") {
    return null;
  }
  return trimmed;
}

/**
 * Validates that an auth token is non-empty, not a placeholder ("null"/"undefined"),
 * and if formatted as a JWT (header.payload.signature), has a valid non-expired payload.
 */
export function isAuthTokenValid(token: string | null | undefined): token is string {
  const normalized = normalizeTokenString(token);
  if (!normalized) return false;

  const parts = normalized.split(".");
  if (parts.length === 3) {
    try {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
      const jsonStr =
        typeof atob === "function"
          ? atob(padded)
          : Buffer.from(padded, "base64").toString("utf8");
      const payload = JSON.parse(jsonStr) as Record<string, unknown>;
      if (typeof payload !== "object" || payload === null) {
        return false;
      }
      if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizeTokenString(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN));
  } catch {
    return null;
  }
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizeTokenString(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN));
  } catch {
    return null;
  }
}

export function clearStoredRefreshToken(): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    } catch {
      // Ignore storage errors
    }
  }
  clearAuthCookie(STORAGE_KEYS.REFRESH_TOKEN);
}

export function setStoredAuthTokens(accessToken?: string | null, refreshToken?: string | null): void {
  if (typeof window !== "undefined") {
    try {
      if (accessToken) {
        localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, accessToken);
      }
      if (refreshToken) {
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      }
    } catch {
      // Ignore storage errors
    }
  }

  if (accessToken) {
    setAuthCookie(STORAGE_KEYS.AUTH_TOKEN, accessToken);
  }
  if (refreshToken) {
    setAuthCookie(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  }
}

export function clearStoredAuthSession(options: { emitEvent?: boolean } = {}): void {
  const { emitEvent = true } = options;

  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_SESSION);
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    } catch {
      // Ignore storage errors
    }
  }

  clearAuthCookie(STORAGE_KEYS.AUTH_TOKEN);
  clearAuthCookie(STORAGE_KEYS.REFRESH_TOKEN);
  clearAuthCookie(STORAGE_KEYS.USER_SESSION);

  if (emitEvent && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }
}

/**
 * Safely parses a Response body as JSON when possible, falling back to plain text.
 */
export async function parseResponsePayload(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function extractTokenFields(parsed: unknown): {
  accessToken: string | null;
  refreshToken: string | null;
  isExplicitFailure: boolean;
} {
  const record =
    typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};

  if (record.success === false) {
    return { accessToken: null, refreshToken: null, isExplicitFailure: true };
  }

  const dataObj =
    typeof record.data === "object" && record.data !== null
      ? (record.data as Record<string, unknown>)
      : record;

  const accessToken =
    normalizeTokenString(dataObj.accessToken) ||
    normalizeTokenString(dataObj.token) ||
    normalizeTokenString(dataObj.access_token) ||
    normalizeTokenString(record.accessToken) ||
    normalizeTokenString(record.token) ||
    normalizeTokenString(record.access_token);

  const refreshToken =
    normalizeTokenString(dataObj.refreshToken) ||
    normalizeTokenString(dataObj.refresh_token) ||
    normalizeTokenString(record.refreshToken) ||
    normalizeTokenString(record.refresh_token);

  return { accessToken, refreshToken, isExplicitFailure: false };
}

/**
 * Exchanges the stored refreshToken for a new access token via POST /api/auth/refresh.
 * Deduplicates concurrent refresh calls into a single in-flight request.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") {
    return null;
  }

  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async (): Promise<string | null> => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      clearStoredAuthSession();
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(API_ENDPOINTS.AUTH_REFRESH, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refreshToken }),
        signal: controller.signal,
      });

      const parsed = await parseResponsePayload(response);
      if (!response.ok) {
        clearStoredAuthSession();
        return null;
      }

      const { accessToken, refreshToken: rotatedRefreshToken, isExplicitFailure } =
        extractTokenFields(parsed);

      if (isExplicitFailure || !isAuthTokenValid(accessToken)) {
        clearStoredAuthSession();
        return null;
      }

      setStoredAuthTokens(accessToken, rotatedRefreshToken);
      return accessToken;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

export interface AuthFetchOptions extends RequestInit {
  skipAuthRefresh?: boolean;
}

/**
 * Fetch wrapper that attaches the stored Bearer token and, on HTTP 401,
 * refreshes the access token once via /api/auth/refresh and retries the request once.
 */
export async function fetchWithAuth(
  url: string,
  options: AuthFetchOptions = {}
): Promise<Response> {
  const { skipAuthRefresh = false, headers: customHeaders, ...fetchOptions } = options;

  const buildHeaders = (overrideAccessToken?: string | null): Headers => {
    const headers = new Headers(customHeaders);
    if (!headers.has("Content-Type") && !(fetchOptions.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }
    if (!headers.has("Accept")) {
      headers.set("Accept", "application/json");
    }

    if (overrideAccessToken) {
      headers.set("Authorization", `Bearer ${overrideAccessToken}`);
    } else if (!headers.has("Authorization")) {
      const token = getStoredAccessToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    return headers;
  };

  const response = await fetch(url, {
    ...fetchOptions,
    headers: buildHeaders(),
  });

  const isRefreshEndpoint =
    url === API_ENDPOINTS.AUTH_REFRESH || url.endsWith("/api/auth/refresh");

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !isRefreshEndpoint &&
    typeof window !== "undefined"
  ) {
    const newAccessToken = await refreshAccessToken();
    if (newAccessToken) {
      // Retry the original request at most once with the refreshed access token
      return fetch(url, {
        ...fetchOptions,
        headers: buildHeaders(newAccessToken),
      });
    }
  }

  return response;
}

export interface ServiceRequestOptions extends AuthFetchOptions {
  unwrapData?: boolean;
  errorPrefix?: string;
}

/**
 * Performs an authenticated JSON request with automatic 401 token refresh (1 retry)
 * and standardized response unwrapping / error formatting.
 */
export async function requestWithAuth<T>(
  url: string,
  options: ServiceRequestOptions = {}
): Promise<T> {
  const { unwrapData = true, errorPrefix = "API error", ...fetchOptions } = options;
  const response = await fetchWithAuth(url, fetchOptions);
  const parsedData = await parseResponsePayload(response);

  if (!response.ok) {
    const errorMsg =
      typeof parsedData === "object" && parsedData !== null && "message" in parsedData
        ? String((parsedData as { message: unknown }).message)
        : typeof parsedData === "string" && parsedData.length > 0
        ? parsedData
        : `${errorPrefix}: ${response.status} ${response.statusText}`;
    const err = new Error(errorMsg);
    (err as unknown as { status: number }).status = response.status;
    throw err;
  }

  if (unwrapData && typeof parsedData === "object" && parsedData !== null && "data" in parsedData) {
    return (parsedData as { data: T }).data;
  }

  return parsedData as T;
}
