import { API_ENDPOINTS } from "@/constants/api";
import { requestWithAuth } from "@/lib/auth-refresh";
import {
  OtpGeneratePayload,
  OtpGenerateResponse,
  OtpTestVerifyPayload,
  OtpTestVerifyResponse,
} from "@/types/otp";

/**
 * Service for communicating with the Real OTP Service API
 * Uses /api/otp/v1/test/generate and /api/otp/v1/test/verify
 */
class OtpService {
  private async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    return requestWithAuth<T>(url, {
      ...options,
      unwrapData: false,
      errorPrefix: "OTP Service API error",
    });
  }

  /**
   * Generates and dispatches an OTP challenge
   * POST /api/otp/v1/test/generate
   * Payload:
   * {
   *   "secretKey": "",
   *   "purposeId": "",
   *   "userId": "",
   *   "channel": ["WHATSAPP", "EMAIL", "SMS"]
   * }
   */
  async generateOtp(payload: OtpGeneratePayload): Promise<OtpGenerateResponse> {
    const directUrl = API_ENDPOINTS.OTP_TEST_GENERATE;
    const localProxyUrl = "/api/otp/v1/test/generate";

    const body = {
      secretKey: payload.secretKey.trim(),
      purposeId: payload.purposeId.trim(),
      userId: payload.userId.trim(),
      channel: payload.channel,
    };

    let res: unknown;
    try {
      res = await this.request<unknown>(directUrl, {
        method: "POST",
        body: JSON.stringify(body),
      });
    } catch (err: unknown) {
      // If direct backend request failed due to connection/CORS and directUrl is not the local route, try local proxy route
      if (directUrl !== localProxyUrl && err instanceof TypeError) {
        try {
          res = await this.request<unknown>(localProxyUrl, {
            method: "POST",
            body: JSON.stringify(body),
          });
        } catch {
          throw err;
        }
      } else {
        throw err;
      }
    }

    const record = (typeof res === "object" && res !== null ? res : {}) as Record<string, unknown>;
    const dataObj = (typeof record.data === "object" && record.data !== null ? record.data : {}) as Record<string, unknown>;

    // Find any debug code or generated OTP code returned by the backend
    const extractedCode =
      (typeof dataObj.code === "string" && dataObj.code) ||
      (typeof dataObj.otp === "string" && dataObj.otp) ||
      (typeof dataObj.token === "string" && dataObj.token) ||
      (typeof record.code === "string" && record.code) ||
      (typeof record.otp === "string" && record.otp) ||
      (typeof record.debugCode === "string" && record.debugCode) ||
      (typeof record.token === "string" && record.token) ||
      undefined;

    return {
      success: record.success !== false,
      message: String(
        record.message || dataObj.message || "OTP challenge generated and dispatched successfully."
      ),
      data: record.data,
      code: extractedCode,
      debugCode: extractedCode,
      requestId: String(record.requestId || dataObj.requestId || `req_${Date.now()}`),
      status: String(record.status || dataObj.status || "SENT"),
      raw: res,
    };
  }

  /**
   * Verifies an OTP code
   * POST /api/otp/v1/test/verify
   * Payload:
   * {
   *   "secretKey": "",
   *   "userId": "",
   *   "code": ""
   * }
   */
  async verifyOtp(payload: OtpTestVerifyPayload): Promise<OtpTestVerifyResponse> {
    const directUrl = API_ENDPOINTS.OTP_TEST_VERIFY;
    const localProxyUrl = "/api/otp/v1/test/verify";

    const body = {
      secretKey: payload.secretKey.trim(),
      userId: payload.userId.trim(),
      code: payload.code.trim(),
    };

    let res: unknown;
    try {
      res = await this.request<unknown>(directUrl, {
        method: "POST",
        body: JSON.stringify(body),
      });
    } catch (err: unknown) {
      if (directUrl !== localProxyUrl && err instanceof TypeError) {
        try {
          res = await this.request<unknown>(localProxyUrl, {
            method: "POST",
            body: JSON.stringify(body),
          });
        } catch {
          throw err;
        }
      } else {
        throw err;
      }
    }

    const record = (typeof res === "object" && res !== null ? res : {}) as Record<string, unknown>;
    const dataObj = (typeof record.data === "object" && record.data !== null ? record.data : {}) as Record<string, unknown>;

    const isVerified =
      record.verified === true ||
      dataObj.verified === true ||
      record.status === "VERIFIED" ||
      dataObj.status === "VERIFIED" ||
      record.success === true;

    return {
      success: record.success !== false,
      verified: isVerified,
      message: String(
        record.message || dataObj.message || (isVerified ? "OTP verified successfully!" : "Verification failed.")
      ),
      data: record.data,
      attemptsRemaining: typeof record.attemptsRemaining === "number" ? record.attemptsRemaining : 3,
      raw: res,
    };
  }
}

export const otpService = new OtpService();
