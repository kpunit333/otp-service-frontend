import { AxiosRequestConfig, Method } from "axios";
import { ApiResponse } from "@/types/api";
import { ApiError } from "@/lib/api-error";
import { AuthAxiosRequestConfig, axiosInstance, toApiError } from "@/lib/auth-refresh";

export { ApiError };

export interface RequestOptions {
  method?: Method;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  headers?: AxiosRequestConfig["headers"];
  timeoutMs?: number;
  retries?: number;
  skipAuthRefresh?: boolean;
  authRefreshMaxRetries?: number;
  signal?: AbortSignal;
}

/**
 * Resilient Axios-based API Client with automatic JSON handling, query string handling,
 * request timeouts, 401 refresh retry, and exponential backoff retry.
 */
export async function apiClient<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    params,
    timeoutMs = 10000,
    retries = 1,
    skipAuthRefresh = false,
    authRefreshMaxRetries,
    headers,
    signal,
  } = options;

  let attempts = 0;
  let lastError: ApiError | null = null;

  while (attempts <= retries) {
    attempts++;

    try {
      const config: AuthAxiosRequestConfig = {
        url: endpoint,
        method,
        headers,
        params,
        data: body,
        timeout: timeoutMs,
        signal,
        skipAuthRefresh,
        authRefreshMaxRetries,
      };

      const response = await axiosInstance.request<unknown>(config);
      const data = response.data;

      if (typeof data === "object" && data !== null && "data" in data) {
        return (data as ApiResponse<T>).data as T;
      }

      return data as T;
    } catch (err: unknown) {
      const error = toApiError(err, timeoutMs);
      lastError = error;

      // Only retry on network errors or 5xx server errors
      if (attempts <= retries && (error.code === "NETWORK_ERROR" || error.status >= 500)) {
        await new Promise((res) => setTimeout(res, attempts * 500));
        continue;
      }

      throw error;
    }
  }

  throw lastError || new ApiError("Maximum retries reached", "RETRY_EXHAUSTED");
}
