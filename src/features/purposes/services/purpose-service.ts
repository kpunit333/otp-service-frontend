import { API_ENDPOINTS } from "@/constants/api";
import { requestWithAuth } from "@/lib/auth-refresh";
import {
  Purpose,
  CreatePurposePayload,
  UpdatePurposePayload,
} from "@/types/purpose";

/**
 * Service for communicating with the Organization Purpose Service API on the real API server
 */
class PurposeService {
  private async request<T>(
    url: string,
    options: RequestInit = {}
  ): Promise<T> {
    return requestWithAuth<T>(url, {
      ...options,
      unwrapData: true,
      errorPrefix: "Purpose Service API error",
    });
  }

  /**
   * Normalizes a raw purpose entity into the standard Purpose interface
   */
  private normalizePurpose(item: unknown): Purpose {
    const p = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
    const code = String(p.code || p.id || p.purposeId || "");
    const id = p.id ? String(p.id) : (p.purposeId ? String(p.purposeId) : code);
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
   * Retrieves all purposes belonging to the specified organization
   * GET /api/organizations/v1/{organizationCode}/purpose
   */
  async getPurposes(organizationCode: string): Promise<Purpose[]> {
    if (!organizationCode) return [];
    const url = API_ENDPOINTS.ORGANIZATION_PURPOSES(organizationCode);
    const res = await this.request<unknown>(url, { method: "GET" });

    let rawList: unknown[] = [];
    if (Array.isArray(res)) {
      rawList = res;
    } else if (typeof res === "object" && res !== null) {
      const record = res as Record<string, unknown>;
      if (Array.isArray(record.data)) {
        rawList = record.data;
      } else if (Array.isArray(record.purposes)) {
        rawList = record.purposes;
      }
    }

    return rawList.map((item) => this.normalizePurpose(item));
  }

  /**
   * Retrieves details of a specific purpose
   * GET /api/organizations/v1/{organizationCode}/purpose/{purposeCode}
   */
  async getPurpose(organizationCode: string, purposeCode: string): Promise<Purpose> {
    const url = API_ENDPOINTS.ORGANIZATION_PURPOSE_DETAIL(organizationCode, purposeCode);
    const res = await this.request<unknown>(url, { method: "GET" });
    return this.normalizePurpose(res);
  }

  /**
   * Creates a new purpose for the specified organization
   * POST /api/organizations/v1/{organizationCode}/purpose/ or /purpose
   */
  async createPurpose(
    organizationCode: string,
    payload: CreatePurposePayload
  ): Promise<Purpose> {
    const baseUrl = API_ENDPOINTS.ORGANIZATION_PURPOSES(organizationCode);
    // User specification states: POST /api/organizations/v1/{organizationCode}/purpose/
    const targetUrl = `${baseUrl}/`;

    const body: Record<string, unknown> = {
      name: payload.name.trim(),
    };
    if (payload.description !== undefined) {
      body.description = payload.description.trim();
    }
    if (payload.expireAt !== undefined) {
      body.expireAt = payload.expireAt;
    }

    try {
      const res = await this.request<unknown>(targetUrl, {
        method: "POST",
        body: JSON.stringify(body),
      });
      return this.normalizePurpose(res);
    } catch (err: unknown) {
      // If trailing slash caused 404, fallback to endpoint without trailing slash
      if (err && typeof err === "object" && "status" in err && (err as { status: number }).status === 404) {
        const fallbackRes = await this.request<unknown>(baseUrl, {
          method: "POST",
          body: JSON.stringify(body),
        });
        return this.normalizePurpose(fallbackRes);
      }
      throw err;
    }
  }

  /**
   * Updates an existing purpose entity
   * PATCH /api/organizations/v1/{organizationCode}/purpose/{purposeCode}
   */
  async updatePurpose(
    organizationCode: string,
    purposeCode: string,
    payload: UpdatePurposePayload
  ): Promise<Purpose> {
    const url = API_ENDPOINTS.ORGANIZATION_PURPOSE_DETAIL(organizationCode, purposeCode);
    const body: Record<string, unknown> = {};
    if (payload.name !== undefined) {
      body.name = payload.name.trim();
    }
    if (payload.description !== undefined) {
      body.description = payload.description.trim();
    }
    if (payload.expireAt !== undefined) {
      body.expireAt = payload.expireAt;
    }

    const res = await this.request<unknown>(url, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return this.normalizePurpose(res);
  }

  /**
   * Deletes a specific purpose entity
   * DELETE /api/organizations/v1/{organizationCode}/purpose/{purposeCode}
   */
  async deletePurpose(organizationCode: string, purposeCode: string): Promise<void> {
    const url = API_ENDPOINTS.ORGANIZATION_PURPOSE_DETAIL(organizationCode, purposeCode);
    await this.request(url, { method: "DELETE" });
  }
}

export const purposeService = new PurposeService();
