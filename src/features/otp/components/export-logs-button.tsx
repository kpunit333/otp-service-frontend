"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/providers/toast-provider";
import { Download } from "lucide-react";

export function ExportLogsButton() {
  const { showToast } = useToast();

  const handleExport = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            environment: "production",
            note: "Audit log exported from Orion Security ledger.",
          },
          null,
          2
        )
      );
    const dlAnchor = document.createElement("a");
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `otp_audit_logs_${Date.now()}.json`);
    dlAnchor.click();
    showToast("Audit ledger exported successfully", "success");
  };

  return (
    <Button
      variant="outline"
      leftIcon={<Download size={14} />}
      onClick={handleExport}
    >
      Export Ledger (JSON)
    </Button>
  );
}
