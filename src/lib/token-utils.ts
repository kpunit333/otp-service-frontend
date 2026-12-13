import type { User } from "@/features/auth/types/auth";

export function normalizeTokenString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "null") {
    return null;
  }
  return trimmed;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonStr =
      typeof atob === "function"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(jsonStr) as Record<string, unknown>;
    return typeof payload === "object" && payload !== null ? payload : null;
  } catch {
    return null;
  }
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
    const payload = decodeJwtPayload(normalized);
    if (!payload) return false;
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return false;
    }
  }

  return true;
}

/**
 * Extracts fallback user metadata from a JWT token when USER_SESSION is missing.
 */
export function decodeUserFromToken(token: string | null | undefined): User | null {
  const normalized = normalizeTokenString(token);
  if (!normalized) return null;

  const payload = decodeJwtPayload(normalized);
  if (!payload) {
    return {
      code: "",
      name: "Organization",
      status: "Active",
    };
  }

  const orgId =
    (payload.organizationId as string | number | undefined) ??
    (payload.organization_id as string | number | undefined) ??
    (payload.orgId as string | number | undefined) ??
    (payload.id as string | number | undefined) ??
    (payload.sub as string | undefined);

  const code = String(
    payload.code ??
      payload.organizationCode ??
      payload.organization_code ??
      payload.orgCode ??
      ""
  );

  const email = typeof payload.email === "string" ? payload.email : undefined;
  const name = String(payload.name ?? payload.organizationName ?? (email || code || "Organization"));
  const status = String(payload.status ?? "Active");

  return {
    id: orgId,
    organizationId: orgId,
    organization_id: orgId,
    code,
    name,
    email,
    status,
  };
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
