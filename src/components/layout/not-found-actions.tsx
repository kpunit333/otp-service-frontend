"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/providers/toast-provider";
import { ROUTES } from "@/constants/routes";
import { ArrowLeft, Home, LogOut } from "lucide-react";

export function NotFoundActions() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(isAuthenticated ? ROUTES.DASHBOARD : ROUTES.HOME);
    }
  };

  const handleLogoutConfirm = () => {
    setIsLogoutConfirmOpen(false);
    logout();
    showToast("Signed out successfully.", "info", "Session Ended");
    router.push(ROUTES.AUTH);
  };

  return (
    <>
      {pathname && (
        <div
          style={{
            marginTop: "0.5rem",
            padding: "0.4rem 0.85rem",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            border: "1px solid var(--border-subtle)",
            fontFamily: "var(--font-mono)",
            fontSize: "0.8rem",
            color: "var(--accent-cyan)",
            display: "inline-block",
            wordBreak: "break-all",
          }}
        >
          Missing: {pathname}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.85rem",
          justifyContent: "center",
          width: "100%",
          paddingTop: "0.5rem",
        }}
      >
        <button
          type="button"
          onClick={handleGoBack}
          className="nf-action-btn nf-btn-back"
          title="Return to your previous screen"
        >
          <ArrowLeft size={17} className="nf-icon-arrow" />
          <span>Go Back</span>
        </button>

        <Link
          href={isAuthenticated ? ROUTES.DASHBOARD : ROUTES.HOME}
          className="nf-action-btn nf-btn-home"
          title={isAuthenticated ? "Open Dashboard" : "Return to Home Page"}
        >
          <Home size={17} className="nf-icon-home" />
          <span>{isAuthenticated ? "Dashboard" : "Home"}</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsLogoutConfirmOpen(true)}
          className="nf-action-btn nf-btn-logout"
          title="Terminate current user session"
        >
          <LogOut size={16} className="nf-icon-logout" />
          <span>Log Out</span>
        </button>
      </div>

      <ConfirmDialog
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirm={handleLogoutConfirm}
        title="Sign Out"
        description={<span>Are you sure you want to end your current session ?</span>}
        confirmLabel="Yes, Sign Out"
        cancelLabel="Stay Logged In"
        variant="danger"
        icon="logout"
      />
    </>
  );
}
