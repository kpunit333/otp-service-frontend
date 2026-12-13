import { Project } from "@/types/project";
import { Purpose } from "@/types/purpose";

function extractArray(res: unknown, nestedKey: string): unknown[] {
  if (Array.isArray(res)) {
    return res;
  }
  if (typeof res === "object" && res !== null) {
    const record = res as Record<string, unknown>;
    if (Array.isArray(record.data)) {
      return record.data;
    }
    if (Array.isArray(record[nestedKey])) {
      return record[nestedKey] as unknown[];
    }
  }
  return [];
}

/**
 * Normalizes a raw project payload or list returned by the backend API.
 */
export function normalizeProjectsResponse(res: unknown): Project[] {
  const rawList = extractArray(res, "projects");
  const fallbackCreatedAt = new Date().toISOString();

  return rawList.map((item) => {
    const p = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;

    let channels: string[] = [];
    if (Array.isArray(p.channels)) {
      channels = p.channels.map(String).map((c) => c.toUpperCase());
    } else if (Array.isArray(p.channel)) {
      channels = p.channel.map(String).map((c) => c.toUpperCase());
    } else if (typeof p.channels === "string" && p.channels.trim()) {
      channels = p.channels.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
    } else if (typeof p.channel === "string" && p.channel.trim()) {
      channels = p.channel.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
    }

    return {
      code: String(p.code || ""),
      name: String(p.name || ""),
      email: String(p.email || ""),
      secretKey: String(p.secretKey || ""),
      status: String(p.status || "Active"),
      description: p.description ? String(p.description) : "",
      createdAt: String(p.createdAt || fallbackCreatedAt),
      expireAt: p.expireAt ? String(p.expireAt) : undefined,
      channels,
    };
  });
}

/**
 * Normalizes a raw purpose object returned by the backend API.
 */
export function normalizePurpose(item: unknown): Purpose {
  const p = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
  const code = String(p.code || p.id || p.purposeId || "");
  const id = p.id ? String(p.id) : p.purposeId ? String(p.purposeId) : code;

  return {
    code,
    id,
    name: String(p.name || ""),
    description: p.description ? String(p.description) : "",
    createdAt: String(p.createdAt || new Date().toISOString()),
    expireAt: p.expireAt ? String(p.expireAt) : null,
  };
}

/**
 * Normalizes a raw purposes list response returned by the backend API.
 */
export function normalizePurposesResponse(res: unknown): Purpose[] {
  return extractArray(res, "purposes").map((item) => normalizePurpose(item));
}
