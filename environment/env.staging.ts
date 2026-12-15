import { AppEnv } from "./env.base";

export const env: AppEnv = {
  appName: "Orion Security",
  appDescription: "Enterprise OTP & Verification Delivery Platform [Staging Preview]",
  appUrl: "https://springboot-microservices.vercel.app",
  appEnv: "staging",
  apiBaseUrl: "https://springboot-microservices.vercel.app/",
  isMockEnabled: false,
  otpExpirySeconds: 300,
  otpCodeLength: 6,
  otpMaxAttempts: 3,
  otpResendCooldownSeconds: 120, // 2 minutes resend counter
  authRefreshMaxRetries: 1,
};
