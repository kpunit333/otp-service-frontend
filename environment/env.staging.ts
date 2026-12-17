import { AppEnv } from "./env.base";

export const env: AppEnv = {
  appName: "Orion Security",
  appDescription: "Enterprise OTP & Verification Delivery Platform [Staging Preview]",
  appUrl: "https://api-gateway-psi-two.vercel.app",
  appEnv: "staging",
  apiBaseUrl: "https://api-gateway-psi-two.vercel.app/",
  isMockEnabled: false,
  otpExpirySeconds: 300,
  otpCodeLength: 6,
  otpMaxAttempts: 3,
  otpResendCooldownSeconds: 120, // 2 minutes resend counter
  authRefreshMaxRetries: 1,
};
