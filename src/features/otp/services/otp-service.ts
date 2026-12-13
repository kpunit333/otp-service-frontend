import { apiService } from "@/lib/api-service";
import {
  OtpGeneratePayload,
  OtpGenerateResponse,
  OtpTestVerifyPayload,
  OtpTestVerifyResponse,
  OtpUserDto,
} from "@/types/otp";

function cleanUserDto(user: OtpUserDto): OtpUserDto {
  const cleaned: OtpUserDto = {};
  if (user.id?.trim()) cleaned.id = user.id.trim();
  if (user.email?.trim()) cleaned.email = user.email.trim();
  if (user.phone?.trim()) cleaned.phone = user.phone.trim();
  if (user.countryCode?.trim()) cleaned.countryCode = user.countryCode.trim();
  if (user.whatsapp?.trim()) cleaned.whatsapp = user.whatsapp.trim();
  return cleaned;
}

/**
 * Builds the exact OtpGenerateRequest JSON body expected by POST /api/otp/v1/test/generate.
 */
export function buildOtpGenerateRequestBody(payload: OtpGeneratePayload) {
  return {
    secretKey: payload.secretKey.trim(),
    purposeId: payload.purposeId.trim(),
    user: cleanUserDto(payload.user),
    channels: payload.channels,
    ...(payload.dispatchMode ? { dispatchMode: payload.dispatchMode } : {}),
  };
}

/**
 * Builds the exact OtpVerifyRequest JSON body expected by POST /api/otp/v1/test/verify.
 */
export function buildOtpVerifyRequestBody(payload: OtpTestVerifyPayload) {
  return {
    secretKey: payload.secretKey.trim(),
    user: cleanUserDto(payload.user),
    otp: payload.otp.trim(),
  };
}

/**
 * Service for communicating with the Real OTP Service API
 * Uses /api/otp/v1/test/generate and /api/otp/v1/test/verify
 */
class OtpService {
  /**
   * Generates and dispatches an OTP challenge
   * POST /api/otp/v1/test/generate
   * Payload (OtpGenerateRequest):
   * {
   *   "secretKey": "",
   *   "purposeId": "",
   *   "user": { "id": "", "email": "", "phone": "", "countryCode": "", "whatsapp": "" },
   *   "channels": ["WHATSAPP", "EMAIL", "SMS"],
   *   "dispatchMode": "WAY_1" | "WAY_2" | "BOTH"
   * }
   */
  async generateOtp(payload: OtpGeneratePayload): Promise<OtpGenerateResponse> {
    const body = buildOtpGenerateRequestBody(payload);

    const res = await apiService.post<unknown>({
      key: "OTP_TEST_GENERATE",
      data: body,
      unwrapData: false,
    });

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
   * Payload (OtpVerifyRequest):
   * {
   *   "secretKey": "",
   *   "user": { "id": "", "email": "", "phone": "", "countryCode": "", "whatsapp": "" },
   *   "otp": ""
   * }
   */
  async verifyOtp(payload: OtpTestVerifyPayload): Promise<OtpTestVerifyResponse> {
    const body = buildOtpVerifyRequestBody(payload);

    const res = await apiService.post<unknown>({
      key: "OTP_TEST_VERIFY",
      data: body,
      unwrapData: false,
    });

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
