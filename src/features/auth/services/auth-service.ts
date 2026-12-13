import {
  LoginFormData,
  SignupFormData,
  OrganizationLoginRequest,
  OrganizationLoginResponse,
  OrganizationCreateResponse,
  User,
} from "../types/auth";
import { ApiError, apiService } from "@/lib/api-service";
import { extractTokenFields, isAuthTokenValid } from "@/lib/token-utils";

export const authService = {
  /**
   * Authenticate Organization via real API server using Code or Email
   */
  async authenticate(
    data: LoginFormData
  ): Promise<{
    success: boolean;
    user?: User;
    token?: string;
    refreshToken?: string;
    error?: string;
    message?: string;
  }> {
    const rawIdentifier = (data.identifier || data.name || "").trim();
    const isEmail = rawIdentifier.includes("@");

    // Exact login payload required by organization service:
    // { "code": "", "email": "", "password": "" }
    const payload: OrganizationLoginRequest = {
      code: isEmail ? "" : rawIdentifier,
      email: isEmail ? rawIdentifier : "",
      password: data.password,
    };

    try {
      const resJson = await apiService.post<OrganizationLoginResponse, OrganizationLoginRequest>({
        key: "ORGANIZATION_LOGIN",
        data: payload,
        unwrapData: false,
        skipAuthRefresh: true,
      });

      if (resJson.success === false) {
        return {
          success: false,
          error: resJson.message || "Invalid organization code, email, or password",
        };
      }

      const { accessToken, refreshToken } = extractTokenFields(resJson);
      if (!isAuthTokenValid(accessToken)) {
        return {
          success: false,
          error: "Authentication failed: server did not return a valid access token.",
        };
      }

      const rawUser =
        resJson.data?.user ||
        (resJson.data as unknown as Record<string, unknown>) ||
        (resJson as unknown as Record<string, unknown>);
      const orgId =
        (rawUser as { organization_id?: number | string })?.organization_id ||
        (rawUser as { organizationId?: number | string })?.organizationId ||
        (rawUser as { id?: number | string })?.id ||
        resJson.data?.organization_id ||
        resJson.data?.organizationId;
      const orgName = (rawUser as { name?: string })?.name || rawIdentifier;
      const orgCode = (rawUser as { code?: string })?.code || (!isEmail ? rawIdentifier : "");
      const orgStatus = (rawUser as { status?: string })?.status || "Active";
      const orgEmail = (rawUser as { email?: string })?.email || (isEmail ? rawIdentifier : undefined);

      const user: User = {
        id: orgId,
        organizationId: orgId,
        organization_id: orgId,
        code: orgCode,
        name: orgName,
        email: orgEmail,
        status: orgStatus,
      };

      return {
        success: true,
        user,
        token: accessToken ?? undefined,
        refreshToken: refreshToken ?? undefined,
        message: resJson.message || "Organization login successful",
      };
    } catch (err: unknown) {
      if (!(err instanceof ApiError) || err.code === "NETWORK_ERROR") {
        console.error("AuthService login error:", err);
      }
      return {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to connect to authentication server. Please check your network.",
      };
    }
  },

  /**
   * Create new organization entity via real API server (requires name, email, password)
   */
  async register(
    data: SignupFormData
  ): Promise<{
    success: boolean;
    organization?: OrganizationCreateResponse["data"];
    user?: User;
    error?: string;
    message?: string;
  }> {
    const payload: Record<string, string> = {
      name: data.name.trim(),
      email: data.email.trim(),
      password: data.password,
    };
    if (data.code?.trim()) {
      payload.code = data.code.trim();
    }

    try {
      const resJson = await apiService.post<OrganizationCreateResponse, Record<string, string>>({
        key: "ORGANIZATION_CREATE",
        data: payload,
        unwrapData: false,
        skipAuthRefresh: true,
      });

      if (resJson.success === false) {
        return {
          success: false,
          error: resJson.message || "Failed to create organization entity",
        };
      }

      const orgData = resJson.data;
      const orgId =
        (orgData as { organization_id?: number | string })?.organization_id ||
        (orgData as { organizationId?: number | string })?.organizationId ||
        (orgData as { id?: number | string })?.id ||
        (resJson as unknown as { organization_id?: number | string })?.organization_id;
      const orgName = orgData?.name || (resJson as unknown as { name?: string })?.name || data.name;
      const orgCode = orgData?.code || (resJson as unknown as { code?: string })?.code || "";
      const orgStatus = orgData?.status || (resJson as unknown as { status?: string })?.status || "Active";
      const orgEmail = (orgData as { email?: string })?.email || (resJson as unknown as { email?: string })?.email || data.email;

      const user: User = {
        id: orgId,
        organizationId: orgId,
        organization_id: orgId,
        code: orgCode,
        name: orgName,
        email: orgEmail,
        status: orgStatus,
      };

      return {
        success: true,
        organization: orgData || { name: orgName, code: orgCode, email: orgEmail, status: orgStatus },
        user,
        message: resJson.message || "Organization created successfully",
      };
    } catch (err: unknown) {
      console.error("AuthService register error:", err);
      return {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to connect to organization server. Please check your network.",
      };
    }
  },
};
