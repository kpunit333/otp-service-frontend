import { AppEnv } from "./env.base";

export const env: AppEnv = {
  appName: "Orion Security",
  appDescription: "Enterprise OTP & Verification Delivery Platform",
  appUrl: "https://orion-services.vercel.app",
  appEnv: "production",
  apiBaseUrl: "https://orion-services.vercel.app",
  isMockEnabled: false,
  otpExpirySeconds: 300,
  otpCodeLength: 6,
  otpMaxAttempts: 3,
  otpResendCooldownSeconds: 120, // 2 minutes resend counter
  authRefreshMaxRetries: 1,
};
