import React from "react";
import { AuthCard } from "@/features/auth/components/auth-card";

export const metadata = {
  title: "Register Organization | Orion Security",
  description: "Create a new organization entity and provision API keys",
};

export default function RegisterPage() {
  return <AuthCard defaultTab="signup" />;
}
