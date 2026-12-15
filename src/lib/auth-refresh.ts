import axios, { AxiosError, AxiosHeaders, AxiosRequestConfig, InternalAxiosRequestConfig } from "axios";
import { env } from "../../environment/env";
import { API_ENDPOINT_REGISTRY } from "@/constants/api";
import { ROUTES } from "@/constants/routes";
import { STORAGE_KEYS } from "@/constants/storage";
import { ApiError } from "@/lib/api-error";
import { resolveBackendUrl } from "@/lib/backend-url";
import { storageService } from "@/lib/storage-service";
import {
  decodeUserFromToken,
  extractTokenFields,
  isAuthTokenValid,
  normalizeTokenString,
} from "@/lib/token-utils";
import { ApiResponse } from "@/types/api";

export { decodeUserFromToken, extractTokenFields, isAuthTokenValid };

const DEFAULT_TIMEOUT_MS = 10000;

export const AUTH_SESSION_EXPIRED_EVENT = "auth:session-expired";

export const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7; // 604800s (7 days)
export const ONE_WEEK_MS = ONE_WEEK_SECONDS * 1000;
const COOKIE_MAX_AGE_SECONDS = ONE_WEEK_SECONDS;
const AUTH_ROUTE_PREFIXES = ["/auth", "/login", "/signup", "/register"];

let inFlightRefresh: Promise<string | null> | null = null;

export interface AuthAxiosRequestConfig<D = unknown> extends AxiosRequestConfig<D> {
  skipAuthRefresh?: boolean;
  authRefreshMaxRetries?: number;
  _authRetryCount?: number;
  _authRetried?: boolean;
}

interface InternalAuthAxiosRequestConfig extends InternalAxiosRequestConfig {
  skipAuthRefresh?: boolean;
  authRefreshMaxRetries?: number;
  _authRetryCount?: number;
  _authRetried?: boolean;
}

export function resolveAuthRefreshMaxRetries(override?: number): number {
  const configured = override ?? env.authRefreshMaxRetries ?? 1;
  if (!Number.isFinite(configured)) return 1;
  return Math.max(0, Math.floor(configured));
}

export const DEFAULT_AUTH_REFRESH_MAX_RETRIES = resolveAuthRefreshMaxRetries();

function getRefreshUrl(): string {
  return resolveBackendUrl(API_ENDPOINT_REGISTRY.AUTH_REFRESH);
}

function isRefreshEndpointUrl(url?: string): boolean {
  if (!url) return false;
  const refreshUrl = getRefreshUrl();
  return url === refreshUrl || url.endsWith(API_ENDPOINT_REGISTRY.AUTH_REFRESH);
}

function setAuthCookie(key: string, value: string, maxAgeSeconds = COOKIE_MAX_AGE_SECONDS): void {
  if (typeof document === "undefined") return;
  document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

function clearAuthCookie(key: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${key}=; path=/; max-age=0; SameSite=Lax`;
}

function readBrowserCookie(key: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${key}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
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

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return normalizeTokenString(readBrowserCookie(STORAGE_KEYS.AUTH_TOKEN));
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    normalizeTokenString(storageService.getItem(STORAGE_KEYS.REFRESH_TOKEN)) ||
    normalizeTokenString(readBrowserCookie(STORAGE_KEYS.REFRESH_TOKEN))
  );
}

export function hasStoredAuthTokens(): boolean {
  return Boolean(getStoredAccessToken() || getStoredRefreshToken());
}

export function isValidRedirectTarget(path: string | null | undefined): path is string {
  if (!path) return false;
  const trimmed = path.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;
  const pathnameOnly = trimmed.split("?")[0].split("#")[0];
  return !AUTH_ROUTE_PREFIXES.some(
    (prefix) => pathnameOnly === prefix || pathnameOnly.startsWith(`${prefix}/`)
  );
}

export function setLastVisitedPath(path: string): void {
  if (typeof window === "undefined" || !isValidRedirectTarget(path)) return;
  storageService.setItem(STORAGE_KEYS.LAST_VISITED_PATH, path);
  setAuthCookie(STORAGE_KEYS.LAST_VISITED_PATH, path, ONE_WEEK_SECONDS);
}

export function getLastVisitedPath(fallback: string = ROUTES.DASHBOARD): string {
  if (typeof window === "undefined") return fallback;
  const fromStorage = storageService.getItem(STORAGE_KEYS.LAST_VISITED_PATH);
  if (isValidRedirectTarget(fromStorage)) return fromStorage;
  const fromCookie = readBrowserCookie(STORAGE_KEYS.LAST_VISITED_PATH);
  if (isValidRedirectTarget(fromCookie)) return fromCookie;
  return fallback;
}

export function ensureSessionRetentionWindow(): void {
  if (typeof window === "undefined") return;
  const nextExpiry = String(Date.now() + ONE_WEEK_MS);
  const existing = Number(storageService.getItem(STORAGE_KEYS.SESSION_EXPIRES_AT) || "0");
  if (!Number.isFinite(existing) || existing <= Date.now()) {
    storageService.setItem(STORAGE_KEYS.SESSION_EXPIRES_AT, nextExpiry);
  }
}

export function clearStoredRefreshToken(): void {
  if (typeof window !== "undefined") {
    storageService.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  }
  clearAuthCookie(STORAGE_KEYS.REFRESH_TOKEN);
}

export function setStoredAuthTokens(accessToken?: string | null, refreshToken?: string | null): void {
  const expiresAt = String(Date.now() + ONE_WEEK_MS);

  if (typeof window !== "undefined") {
    // Never store access token in browser storage; ensure any legacy entry is removed
    storageService.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    if (refreshToken) {
      storageService.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
    if (accessToken || refreshToken) {
      storageService.setItem(STORAGE_KEYS.SESSION_EXPIRES_AT, expiresAt);
    }
  }

  if (accessToken) {
    setAuthCookie(STORAGE_KEYS.AUTH_TOKEN, accessToken, COOKIE_MAX_AGE_SECONDS);
  }
  if (refreshToken) {
    setAuthCookie(STORAGE_KEYS.REFRESH_TOKEN, refreshToken, COOKIE_MAX_AGE_SECONDS);
  }
  if (accessToken || refreshToken) {
    setAuthCookie(STORAGE_KEYS.SESSION_EXPIRES_AT, expiresAt, COOKIE_MAX_AGE_SECONDS);
  }
}

export function clearStoredAuthSession(options: { emitEvent?: boolean } = {}): void {
  const { emitEvent = true } = options;

  if (typeof window !== "undefined") {
    storageService.removeItem(STORAGE_KEYS.USER_SESSION);
    storageService.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    storageService.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    storageService.removeItem(STORAGE_KEYS.SESSION_EXPIRES_AT);
  }

  clearAuthCookie(STORAGE_KEYS.AUTH_TOKEN);
  clearAuthCookie(STORAGE_KEYS.REFRESH_TOKEN);
  clearAuthCookie(STORAGE_KEYS.USER_SESSION);
  clearAuthCookie(STORAGE_KEYS.SESSION_EXPIRES_AT);

  if (emitEvent && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }
}

/**
 * Exchanges the stored refreshToken for a new access token via POST /api/auth/refresh using Axios.
 * Retries the refresh call up to `env.authRefreshMaxRetries` times (default 1) if it fails.
 * Deduplicates concurrent refresh calls into a single in-flight request.
 * Never clears stored tokens on reload or transient failures so sessions persist at least 1 week.
 */
export async function refreshAccessToken(maxRetries?: number): Promise<string | null> {
  if (typeof window === "undefined") {
    return null;
  }

  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const resolvedMaxRetries = resolveAuthRefreshMaxRetries(maxRetries);

  inFlightRefresh = (async (): Promise<string | null> => {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      return null;
    }

    let attempt = 0;
    while (attempt <= resolvedMaxRetries) {
      attempt += 1;
      try {
        const response = await axios.post(
          getRefreshUrl(),
          { refreshToken },
          {
            timeout: DEFAULT_TIMEOUT_MS,
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
          }
        );

        const responseData = response.data as Record<string, unknown> | null | undefined;
        if (
          response.status === 401 ||
          responseData?.status === 401 ||
          responseData?.statusCode === 401
        ) {
          clearStoredAuthSession({ emitEvent: true });
          return null;
        }

        const { accessToken, refreshToken: rotatedRefreshToken, isExplicitFailure } =
          extractTokenFields(response.data);

        if (!isExplicitFailure && isAuthTokenValid(accessToken)) {
          setStoredAuthTokens(accessToken, rotatedRefreshToken);
          return accessToken;
        }
      } catch (err: unknown) {
        if (isUnauthorizedStatusError(err)) {
          clearStoredAuthSession({ emitEvent: true });
          return null;
        }
        // Retry /api/auth/refresh up to resolvedMaxRetries on transient non-401 failures
      }

      if (attempt <= resolvedMaxRetries) {
        await new Promise((res) => setTimeout(res, attempt * 250));
      }
    }

    return null;
  })().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

function isUnauthorizedStatusError(error: unknown): boolean {
  if (axios.isAxiosError(error)) {
    return error.response?.status === 401;
  }
  if (error instanceof ApiError) {
    return error.status === 401;
  }
  if (typeof error === "object" && error !== null && "status" in error) {
    return (error as { status?: unknown }).status === 401;
  }
  return false;
}

export interface AuthRefreshRetryOptions {
  maxRetries?: number;
  skipAuthRefresh?: boolean;
  requestUrl?: string;
}

/**
 * Common handler that executes any async request with the current access token and,
 * on HTTP 401, calls /api/auth/refresh (retrying refresh up to `env.authRefreshMaxRetries` times).
 * Never retries the original request without a valid access token; if refresh succeeds,
 * retries the original request one final time with the new access token.
 */
export async function withAuthRefreshRetry<T>(
  execute: (accessToken: string, attempt: number) => Promise<T>,
  options: AuthRefreshRetryOptions = {}
): Promise<T> {
  const maxRefreshRetries = resolveAuthRefreshMaxRetries(options.maxRetries);
  const accessToken = getStoredAccessToken() ?? "";

  try {
    return await execute(accessToken, 0);
  } catch (error: unknown) {
    const canRefresh =
      typeof window !== "undefined" &&
      isUnauthorizedStatusError(error) &&
      !options.skipAuthRefresh &&
      !isRefreshEndpointUrl(options.requestUrl);

    if (!canRefresh) {
      if (
        typeof window !== "undefined" &&
        isUnauthorizedStatusError(error) &&
        isRefreshEndpointUrl(options.requestUrl)
      ) {
        clearStoredAuthSession({ emitEvent: true });
      }
      throw error;
    }

    const newAccessToken = await refreshAccessToken(maxRefreshRetries);
    // Do not retry the original request without a valid access token
    if (!newAccessToken || !isAuthTokenValid(newAccessToken)) {
      throw error;
    }

    // Refresh succeeded: retry the original request one last time with the new access token
    return execute(newAccessToken, 1);
  }
}

/**
 * Common Axios 401 handler that calls /api/auth/refresh with the stored refreshToken
 * (retrying failed refresh attempts up to `env.authRefreshMaxRetries` times).
 * Never retries the original request without a valid access token, and if refresh succeeds,
 * retries the original request one last time with the new access token.
 */
export async function handleAuthRefreshRetry(error: unknown): Promise<unknown> {
  if (!axios.isAxiosError(error)) {
    return Promise.reject(error);
  }

  const axiosError = error as AxiosError;
  const originalRequest = axiosError.config as InternalAuthAxiosRequestConfig | undefined;

  if (
    axiosError.response?.status === 401 &&
    isRefreshEndpointUrl(originalRequest?.url) &&
    typeof window !== "undefined"
  ) {
    clearStoredAuthSession({ emitEvent: true });
    return Promise.reject(error);
  }

  if (
    axiosError.response?.status === 401 &&
    originalRequest &&
    !originalRequest._authRetried &&
    !originalRequest.skipAuthRefresh &&
    !isRefreshEndpointUrl(originalRequest.url) &&
    typeof window !== "undefined"
  ) {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      // Do not retry original request without access/refresh token
      return Promise.reject(error);
    }

    // Ensure the original request is only ever retried at most once (final attempt)
    originalRequest._authRetried = true;
    originalRequest._authRetryCount = 1;

    const newAccessToken = await refreshAccessToken(originalRequest.authRefreshMaxRetries);
    if (newAccessToken && isAuthTokenValid(newAccessToken)) {
      const headers = AxiosHeaders.from(originalRequest.headers);
      headers.set("Authorization", `Bearer ${newAccessToken}`);
      originalRequest.headers = headers;
      return axiosInstance.request(originalRequest);
    }
  }

  return Promise.reject(error);
}

/**
 * Shared Axios instance configured with Bearer token injection and
 * automatic HTTP 401 token refresh + retry up to `env.authRefreshMaxRetries`.
 */
export const axiosInstance = axios.create({
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

axiosInstance.interceptors.request.use((config) => {
  const headers = AxiosHeaders.from(config.headers);
  if (!headers.has("Authorization")) {
    const token = getStoredAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }
  config.headers = headers;
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: unknown) => handleAuthRefreshRetry(error)
);

function extractResponseErrorDetails(
  parsedData: unknown,
  status: number,
  statusText: string
): { message: string; code: string; details?: unknown } {
  if (typeof parsedData === "object" && parsedData !== null) {
    const record = parsedData as Record<string, unknown>;
    const apiError = record.error as ApiResponse["error"] | undefined;
    if (apiError && typeof apiError === "object") {
      return {
        message: apiError.message || `Request failed with status ${status}`,
        code: apiError.code || `HTTP_${status}`,
        details: apiError.details,
      };
    }
    if (typeof record.message === "string" && record.message.trim().length > 0) {
      return {
        message: record.message,
        code: typeof record.code === "string" ? record.code : `HTTP_${status}`,
      };
    }
  }

  if (typeof parsedData === "string" && parsedData.trim().length > 0) {
    return {
      message: parsedData,
      code: `HTTP_${status}`,
    };
  }

  return {
    message: `API request failed: ${status} ${statusText}`.trim(),
    code: `HTTP_${status}`,
  };
}

/**
 * Normalizes any Axios or runtime error into a structured ApiError.
 */
export function toApiError(err: unknown, timeoutMs = DEFAULT_TIMEOUT_MS): ApiError {
  if (err instanceof ApiError) {
    return err;
  }

  if (axios.isAxiosError(err)) {
    if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT" || err.code === "ERR_CANCELED") {
      return new ApiError(`Request timed out after ${timeoutMs}ms`, "TIMEOUT", 408, undefined, err);
    }

    if (err.response) {
      const errInfo = extractResponseErrorDetails(
        err.response.data,
        err.response.status,
        err.response.statusText
      );
      return new ApiError(errInfo.message, errInfo.code, err.response.status, errInfo.details, err);
    }

    return new ApiError(
      err.message || "Unknown network error",
      "NETWORK_ERROR",
      0,
      undefined,
      err
    );
  }

  return new ApiError(
    err instanceof Error ? err.message : "Unknown network error",
    "NETWORK_ERROR",
    0,
    undefined,
    err
  );
}
