import { env } from "../../environment/env";

const BACKEND_BASE_URL = env.apiBaseUrl
  ? env.apiBaseUrl.startsWith("http://") || env.apiBaseUrl.startsWith("https://")
    ? env.apiBaseUrl
    : `http://${env.apiBaseUrl}`
  : "";

/**
 * Resolves a backend API path against the configured apiBaseUrl without external dependencies.
 */
export function resolveBackendUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const baseUrl = BACKEND_BASE_URL.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
}
