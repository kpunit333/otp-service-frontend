import { AxiosRequestConfig } from "axios";
import { API_ENDPOINT_REGISTRY, ApiEndpointKey } from "@/constants/api";
import { ApiError } from "@/lib/api-error";
import { AuthAxiosRequestConfig, axiosInstance, toApiError } from "@/lib/auth-refresh";
import { resolveBackendUrl } from "@/lib/backend-url";
import { ApiResponse } from "@/types/api";

export { ApiError, resolveBackendUrl };

const DEFAULT_TIMEOUT_MS = 90000;

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
export type PathVariables = Record<string, string | number | null | undefined>;
export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface ApiRequestOptions<TData = unknown> {
  pathVariables?: PathVariables;
  pathVariable?: PathVariables;
  data?: TData;
  queryParams?: QueryParams;
  headers?: AxiosRequestConfig["headers"];
  timeoutMs?: number;
  retries?: number;
  skipAuthRefresh?: boolean;
  authRefreshMaxRetries?: number;
  unwrapData?: boolean;
  signal?: AbortSignal;
}

export interface ApiRequestInput<TData = unknown> extends ApiRequestOptions<TData> {
  key: ApiEndpointKey;
}

const PATH_PARAM_REGEX = /\{([a-zA-Z0-9_]+)\}/g;

function buildRequestUrl(
  key: ApiEndpointKey,
  urlTemplate: string,
  pathVariables?: PathVariables
): string {
  const resolvedPath = urlTemplate.replace(PATH_PARAM_REGEX, (_, name: string) => {
    const rawValue = pathVariables?.[name];
    if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
      throw new ApiError(
        `Missing required path variable "${name}" for endpoint "${key}".`,
        "MISSING_PATH_VARIABLE",
        400
      );
    }
    return encodeURIComponent(String(rawValue).trim());
  });

  return resolveBackendUrl(resolvedPath);
}

function cleanQueryParams(queryParams?: QueryParams): Record<string, string | number | boolean> | undefined {
  if (!queryParams) return undefined;
  const cleaned: Record<string, string | number | boolean> = {};
  Object.entries(queryParams).forEach(([paramKey, paramVal]) => {
    if (paramVal !== undefined && paramVal !== null) {
      cleaned[paramKey] = paramVal;
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

/**
 * Common API Handler powered by Axios that resolves the endpoint URL from API_ENDPOINT_REGISTRY,
 * applies path variables and query params, and executes the HTTP request with
 * timeout, 401 token refresh (1 retry), and error normalization.
 */
export async function commonApiHandler<TResponse = unknown, TData = unknown>(
  method: HttpMethod,
  input: ApiRequestInput<TData>
): Promise<TResponse> {
  const {
    key,
    pathVariables,
    pathVariable,
    data,
    queryParams,
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries,
    skipAuthRefresh = false,
    authRefreshMaxRetries,
    unwrapData = true,
    signal,
  } = input;

  const urlTemplate = key ? API_ENDPOINT_REGISTRY[key] : undefined;
  if (!urlTemplate) {
    throw new ApiError(
      `Invalid or unregistered API endpoint key: "${String(key)}".`,
      "INVALID_ENDPOINT_KEY",
      400
    );
  }

  const url = buildRequestUrl(key, urlTemplate, pathVariables ?? pathVariable);
  const params = cleanQueryParams(queryParams);
  const maxRetries = retries ?? (method === "GET" ? 1 : 0);

  let attempts = 0;
  let lastError: ApiError | null = null;

  while (attempts <= maxRetries) {
    attempts++;

    try {
      const requestConfig: AuthAxiosRequestConfig<TData> = {
        url,
        method,
        headers,
        params,
        data: method !== "GET" ? data : undefined,
        timeout: timeoutMs,
        signal,
        skipAuthRefresh,
        authRefreshMaxRetries,
      };

      const response = await axiosInstance.request<unknown>(requestConfig);
      const parsed = response.data;

      if (unwrapData && typeof parsed === "object" && parsed !== null && "data" in parsed) {
        return (parsed as ApiResponse<TResponse>).data as TResponse;
      }

      return parsed as TResponse;
    } catch (err: unknown) {
      const apiError = toApiError(err, timeoutMs);
      lastError = apiError;

      const isRetryable = apiError.code === "NETWORK_ERROR" || apiError.status >= 500;
      if (attempts <= maxRetries && isRetryable) {
        await new Promise((res) => setTimeout(res, attempts * 500));
        continue;
      }

      throw apiError;
    }
  }

  throw lastError || new ApiError("Maximum retries reached", "RETRY_EXHAUSTED");
}

function normalizeInput<TData>(
  keyOrInput: ApiEndpointKey | ApiRequestInput<TData>,
  options?: ApiRequestOptions<TData>
): ApiRequestInput<TData> {
  if (typeof keyOrInput === "string") {
    return {
      ...(options ?? {}),
      key: keyOrInput,
    };
  }
  return keyOrInput;
}

/**
 * Common API Service exposing dedicated HTTP verb methods (get, post, patch, put, delete)
 * backed by commonApiHandler and Axios.
 */
class ApiService {
  get<TResponse = unknown>(input: ApiRequestInput<never>): Promise<TResponse>;
  get<TResponse = unknown>(key: ApiEndpointKey, options?: ApiRequestOptions<never>): Promise<TResponse>;
  get<TResponse = unknown>(
    keyOrInput: ApiEndpointKey | ApiRequestInput<never>,
    options?: ApiRequestOptions<never>
  ): Promise<TResponse> {
    return commonApiHandler<TResponse, never>("GET", normalizeInput(keyOrInput, options));
  }

  post<TResponse = unknown, TData = unknown>(input: ApiRequestInput<TData>): Promise<TResponse>;
  post<TResponse = unknown, TData = unknown>(
    key: ApiEndpointKey,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse>;
  post<TResponse = unknown, TData = unknown>(
    keyOrInput: ApiEndpointKey | ApiRequestInput<TData>,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse> {
    return commonApiHandler<TResponse, TData>("POST", normalizeInput(keyOrInput, options));
  }

  patch<TResponse = unknown, TData = unknown>(input: ApiRequestInput<TData>): Promise<TResponse>;
  patch<TResponse = unknown, TData = unknown>(
    key: ApiEndpointKey,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse>;
  patch<TResponse = unknown, TData = unknown>(
    keyOrInput: ApiEndpointKey | ApiRequestInput<TData>,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse> {
    return commonApiHandler<TResponse, TData>("PATCH", normalizeInput(keyOrInput, options));
  }

  put<TResponse = unknown, TData = unknown>(input: ApiRequestInput<TData>): Promise<TResponse>;
  put<TResponse = unknown, TData = unknown>(
    key: ApiEndpointKey,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse>;
  put<TResponse = unknown, TData = unknown>(
    keyOrInput: ApiEndpointKey | ApiRequestInput<TData>,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse> {
    return commonApiHandler<TResponse, TData>("PUT", normalizeInput(keyOrInput, options));
  }

  delete<TResponse = unknown, TData = unknown>(input: ApiRequestInput<TData>): Promise<TResponse>;
  delete<TResponse = unknown, TData = unknown>(
    key: ApiEndpointKey,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse>;
  delete<TResponse = unknown, TData = unknown>(
    keyOrInput: ApiEndpointKey | ApiRequestInput<TData>,
    options?: ApiRequestOptions<TData>
  ): Promise<TResponse> {
    return commonApiHandler<TResponse, TData>("DELETE", normalizeInput(keyOrInput, options));
  }
}

export const apiService = new ApiService();
export const commonApiService = apiService;
