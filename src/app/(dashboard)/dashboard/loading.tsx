import React from "react";
import { TableSkeleton } from "@/components/ui/skeletons";

export default function DashboardLoading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div
        className="glass-card"
        style={{
          padding: "1.25rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <div className="skeleton-pulse" style={{ width: "220px", height: "26px" }} />
          <div className="skeleton-pulse" style={{ width: "320px", height: "16px" }} />
        </div>
        <div className="skeleton-pulse" style={{ width: "130px", height: "36px" }} />
      </div>

      <TableSkeleton rows={5} height="360px" />
    </div>
  );
}
