import React from "react";
import { SettingsForm } from "@/features/settings/components/settings-form";

export const metadata = {
  title: "Security Policies & Engine Rules",
  description: "Configure cryptographic expiration times, brute-force lockout thresholds, and webhook notifications",
};

export default function SettingsPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <div>
        <h1 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
          Security Policies & Engine Rules
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
          Configure cryptographic expiration times, brute-force lockout thresholds, and webhook notifications.
        </p>
      </div>

      <SettingsForm />
    </div>
  );
}
