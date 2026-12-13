import React from "react";
import { Badge } from "@/components/ui/badge";
import { ExportLogsButton } from "@/features/otp/components/export-logs-button";
import { OtpLogsTable } from "@/features/otp/components/otp-logs-table";

export const metadata = {
  title: "Verification Audit Ledger",
  description: "Complete historical log of all challenges dispatched, carrier response latencies, and verification attempts",
};

export default function LogsPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.02em" }}>
              Verification Audit Ledger
            </h1>
            <Badge variant="primary">Real-time Stream</Badge>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
            Complete historical log of all challenges dispatched, carrier response latencies, and verification attempts.
          </p>
        </div>

        <ExportLogsButton />
      </div>

      <OtpLogsTable />
    </div>
  );
}
