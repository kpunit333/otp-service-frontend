/**
 * REST API Endpoint Registry & Configuration
 * Purely configured from environment/env.ts with zero .env or proxy dependencies.
 */

export const API_ENDPOINT_REGISTRY = {
  HEALTH: "/api/health",
  OTP_SEND: "/api/otp/send",
  OTP_VERIFY: "/api/otp/verify",
  OTP_LOGS: "/api/otp/logs",
  KEYS: "/api/keys",

  OTP_TEST_GENERATE: "/api/otp/v1/test/generate",
  OTP_TEST_VERIFY: "/api/otp/v1/test/verify",

  ORGANIZATION_CREATE: "/api/organizations/v1/organization",
  ORGANIZATION_LOGIN: "/api/auth/o/login",
  AUTH_REFRESH: "/api/auth/refresh",

  ORGANIZATION_PROJECTS: "/api/organizations/v1/{orgCode}/project",
  ORGANIZATION_PROJECT_DETAIL: "/api/organizations/v1/{orgCode}/project/{projectCode}",

  ORGANIZATION_PURPOSES: "/api/organizations/v1/{orgCode}/purpose",
  ORGANIZATION_PURPOSES_SLASH: "/api/organizations/v1/{orgCode}/purpose/",
  ORGANIZATION_PURPOSE_DETAIL: "/api/organizations/v1/{orgCode}/purpose/{purposeCode}",
} as const;

export type ApiEndpointKey = keyof typeof API_ENDPOINT_REGISTRY;
