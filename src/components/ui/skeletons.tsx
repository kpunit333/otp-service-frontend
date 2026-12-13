import React from "react";

export function TableSkeleton({ rows = 5, height = "340px" }: { rows?: number; height?: string }) {
  return (
    <div
      className="glass-card"
      style={{
        padding: "1.25rem 1.5rem",
        minHeight: height,
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
      }}
    >
      <div className="skeleton-pulse" style={{ height: "38px", width: "100%" }} />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="skeleton-pulse" style={{ height: "44px", width: "100%" }} />
      ))}
    </div>
  );
}

export function SimulatorSkeleton() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1.5rem" }}>
      <div className="glass-card" style={{ padding: "1.5rem", minHeight: "460px", display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div className="skeleton-pulse" style={{ height: "28px", width: "55%" }} />
        <div className="skeleton-pulse" style={{ height: "16px", width: "85%" }} />
        <div className="skeleton-pulse" style={{ height: "44px", width: "100%", marginTop: "0.5rem" }} />
        <div className="skeleton-pulse" style={{ height: "44px", width: "100%" }} />
        <div className="skeleton-pulse" style={{ height: "44px", width: "100%" }} />
        <div className="skeleton-pulse" style={{ height: "72px", width: "100%" }} />
        <div className="skeleton-pulse" style={{ height: "44px", width: "100%", marginTop: "auto" }} />
      </div>
      <div className="glass-card" style={{ padding: "1.5rem", minHeight: "460px", display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div className="skeleton-pulse" style={{ height: "28px", width: "60%" }} />
        <div className="skeleton-pulse" style={{ height: "16px", width: "80%" }} />
        <div className="skeleton-pulse" style={{ height: "68px", width: "100%", marginTop: "0.5rem" }} />
        <div className="skeleton-pulse" style={{ height: "68px", width: "100%" }} />
        <div className="skeleton-pulse" style={{ height: "52px", width: "100%", marginTop: "auto" }} />
      </div>
    </div>
  );
}
