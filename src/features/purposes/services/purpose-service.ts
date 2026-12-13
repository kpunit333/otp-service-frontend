import { apiService } from "@/lib/api-service";
import { normalizePurpose, normalizePurposesResponse } from "@/lib/normalizers";
import {
  Purpose,
  CreatePurposePayload,
  UpdatePurposePayload,
} from "@/types/purpose";

/**
 * Service for communicating with the Organization Purpose Service API on the real API server
 */
class PurposeService {
  /**
   * Retrieves all purposes belonging to the specified organization
   * GET /api/organizations/v1/{organizationCode}/purpose
   */
  async getPurposes(organizationCode: string): Promise<Purpose[]> {
    if (!organizationCode) return [];
    const res = await apiService.get<unknown>({
      key: "ORGANIZATION_PURPOSES",
      pathVariables: { orgCode: organizationCode },
    });

    return normalizePurposesResponse(res);
  }

  /**
   * Retrieves details of a specific purpose
   * GET /api/organizations/v1/{organizationCode}/purpose/{purposeCode}
   */
  async getPurpose(organizationCode: string, purposeCode: string): Promise<Purpose> {
    const res = await apiService.get<unknown>({
      key: "ORGANIZATION_PURPOSE_DETAIL",
      pathVariables: { orgCode: organizationCode, purposeCode },
    });
    return normalizePurpose(res);
  }

  /**
   * Creates a new purpose for the specified organization
   * POST /api/organizations/v1/{organizationCode}/purpose/ or /purpose
   */
  async createPurpose(
    organizationCode: string,
    payload: CreatePurposePayload
  ): Promise<Purpose> {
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
      const res = await apiService.post<unknown>({
        key: "ORGANIZATION_PURPOSES_SLASH",
        pathVariables: { orgCode: organizationCode },
        data: body,
      });
      return normalizePurpose(res);
    } catch (err: unknown) {
      // If trailing slash caused 404, fallback to endpoint without trailing slash
      if (err && typeof err === "object" && "status" in err && (err as { status: number }).status === 404) {
        const fallbackRes = await apiService.post<unknown>({
          key: "ORGANIZATION_PURPOSES",
          pathVariables: { orgCode: organizationCode },
          data: body,
        });
        return normalizePurpose(fallbackRes);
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

    const res = await apiService.patch<unknown>({
      key: "ORGANIZATION_PURPOSE_DETAIL",
      pathVariables: { orgCode: organizationCode, purposeCode },
      data: body,
    });
    return normalizePurpose(res);
  }

  /**
   * Deletes a specific purpose entity
   * DELETE /api/organizations/v1/{organizationCode}/purpose/{purposeCode}
   */
  async deletePurpose(organizationCode: string, purposeCode: string): Promise<void> {
    await apiService.delete<void>({
      key: "ORGANIZATION_PURPOSE_DETAIL",
      pathVariables: { orgCode: organizationCode, purposeCode },
    });
  }
}

export const purposeService = new PurposeService();
