"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { LoginForm } from "./login-form";
import { SignupForm } from "./signup-form";
import { AuthMode } from "../types/auth";
import { useAuth } from "@/providers/auth-provider";
import { ROUTES } from "@/constants/routes";
import {
  getLastVisitedPath,
  hasStoredAuthTokens,
  isValidRedirectTarget,
} from "@/lib/auth-refresh";
import { ShieldCheck, Lock, Loader2 } from "lucide-react";

interface AuthCardProps {
  defaultTab?: AuthMode;
  redirectTo?: string;
  onSuccess?: () => void;
}

const emptySubscribe = () => () => {};

function getLocationSearch(): string {
  return typeof window !== "undefined" ? window.location.search : "";
}

export function AuthCard({ defaultTab = "login", redirectTo, onSuccess }: AuthCardProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const searchStr = useSyncExternalStore(emptySubscribe, getLocationSearch, () => "");
  const searchParams = new URLSearchParams(searchStr);
  const tabParam = searchParams.get("tab");
  const redirectParam = searchParams.get("redirect");

  const [tabOverride, setTabOverride] = useState<AuthMode | null>(null);
  const activeTab: AuthMode =
    tabOverride ?? (tabParam === "signup" || tabParam === "register" ? "signup" : defaultTab);

  const resolvedRedirect =
    redirectParam && isValidRedirectTarget(redirectParam) ? redirectParam : redirectTo;

  const [prefilledCode, setPrefilledCode] = useState<string>("");

  // Redirect directly to the last visited page whenever tokens/session exist
  useEffect(() => {
    if (isAuthenticated || (!isLoading && hasStoredAuthTokens())) {
      const target = isValidRedirectTarget(resolvedRedirect)
        ? resolvedRedirect
        : getLastVisitedPath(ROUTES.DASHBOARD);
      router.replace(target);
    }
  }, [isAuthenticated, isLoading, resolvedRedirect, router]);

  if (isLoading || isAuthenticated) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.75rem",
          padding: "3rem 1rem",
          color: "var(--text-secondary)",
        }}
      >
        <Loader2 size={24} className="animate-spin" style={{ color: "var(--primary)" }} />
        <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>
          {isAuthenticated ? "Session active — redirecting to workspace..." : "Checking session..."}
        </span>
      </div>
    );
  }

  const handleSwitchToLogin = (code?: string) => {
    if (code) {
      setPrefilledCode(code);
    }
    setTabOverride("login");
  };

  const handleSwitchToSignup = () => {
    setTabOverride("signup");
  };

  return (
    <Card
      className="animate-fade-in"
      style={{
        width: "100%",
        maxWidth: "460px",
        margin: "0 auto",
        boxShadow: "var(--shadow-lg), 0 0 35px rgba(99, 102, 241, 0.15)",
        border: "1px solid var(--border-medium)",
      }}
    >
      <CardHeader style={{ textAlign: "center", alignItems: "center" }}>
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "var(--radius-md)",
            background: "linear-gradient(135deg, var(--primary), var(--accent-cyan))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "0.5rem",
            boxShadow: "0 0 20px var(--primary-glow)",
          }}
        >
          <ShieldCheck size={26} color="#ffffff" />
        </div>

        <CardTitle style={{ fontSize: "1.5rem", fontWeight: 800 }}>
          {activeTab === "login" ? "Sign In to Console" : "Create Enterprise Account"}
        </CardTitle>
        <CardDescription style={{ maxWidth: "340px", margin: "0 auto" }}>
          {activeTab === "login"
            ? "Enter your credentials to access OTP logs, simulator, and API keys."
            : "Provision a multi-channel OTP verification cluster with intelligent carrier failover."}
        </CardDescription>

        {/* Interactive Toggle Switch Bar */}
        <div
          style={{
            marginTop: "1.25rem",
            width: "100%",
            display: "flex",
            padding: "4px",
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => setTabOverride("login")}
            className={`auth-tab-btn ${activeTab === "login" ? "active" : "inactive"}`}
          >
            Sign In
          </button>

          <button
            type="button"
            onClick={() => setTabOverride("signup")}
            className={`auth-tab-btn ${activeTab === "signup" ? "active" : "inactive"}`}
          >
            Create Account
          </button>
        </div>
      </CardHeader>

      <CardContent style={{ paddingTop: "0.5rem" }}>
        {activeTab === "login" ? (
          <LoginForm
            key={prefilledCode || "default-login"}
            initialIdentifier={prefilledCode}
            initialName={prefilledCode}
            redirectTo={resolvedRedirect}
            onSuccess={onSuccess}
            onSwitchToSignup={handleSwitchToSignup}
          />
        ) : (
          <SignupForm
            onSuccess={onSuccess}
            onSwitchToLogin={handleSwitchToLogin}
          />
        )}
      </CardContent>

      <CardFooter
        style={{
          justifyContent: "center",
          borderTop: "1px solid var(--border-subtle)",
          paddingTop: "1rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--text-muted)", fontSize: "0.775rem" }}>
          <Lock size={12} color="var(--accent-emerald)" />
          <span>Encrypted with SHA-256 HMAC cryptographic tokens</span>
        </div>
      </CardFooter>
    </Card>
  );
}
