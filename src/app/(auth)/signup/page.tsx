import React from "react";
import { AuthCard } from "@/features/auth/components/auth-card";

export const metadata = {
  title: "Create Account | Orion Security",
  description: "Create a new organization entity and provision API keys",
};

export default function SignupPage() {
  return <AuthCard defaultTab="signup" />;
}
