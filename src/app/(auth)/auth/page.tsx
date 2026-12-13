import React from "react";
import { AuthCard } from "@/features/auth/components/auth-card";

export const metadata = {
  title: "Authentication | Orion Security",
  description: "Sign in or register your organization for Orion Security",
};

export default function AuthPage() {
  return <AuthCard defaultTab="login" />;
}
